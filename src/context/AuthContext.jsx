import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function getDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'professional') return '/pro/dashboard';
  return '/customer/dashboard';
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [roleProfile, setRoleProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState(null);
  const inFlightProfileRef = useRef({});

  const loadUserProfile = useCallback(async (uid) => {
    if (!supabase || !uid) {
      setProfile(null);
      setRoleProfile(null);
      return null;
    }

    if (inFlightProfileRef.current[uid]) {
      return inFlightProfileRef.current[uid];
    }

    const promise = (async () => {
      try {
        let { data: baseProfile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();

        if (error) {
          setAuthError(error.message);
          throw new Error(error.message);
        }

        // Safely recover missing profile row for pre-existing Auth users
        if (!baseProfile) {
          const { data: recovered, error: recErr } = await supabase.rpc('ensure_user_profile');
          if (!recErr && recovered) {
            baseProfile = recovered;
          }
        }

        setProfile(baseProfile);

        if (baseProfile?.role === 'customer') {
          let { data: cust } = await supabase
            .from('customer_profiles')
            .select('*')
            .eq('id', uid)
            .maybeSingle();
          if (!cust) {
            await supabase.rpc('ensure_user_profile');
            const retry = await supabase.from('customer_profiles').select('*').eq('id', uid).maybeSingle();
            cust = retry.data;
          }
          setRoleProfile(cust || null);
        } else if (baseProfile?.role === 'professional') {
          let { data: pro } = await supabase
            .from('professional_profiles')
            .select('*')
            .eq('id', uid)
            .maybeSingle();
          if (!pro) {
            await supabase.rpc('ensure_user_profile');
            const retry = await supabase.from('professional_profiles').select('*').eq('id', uid).maybeSingle();
            pro = retry.data;
          }
          setRoleProfile(pro || null);
        } else {
          setRoleProfile(null);
        }

        return baseProfile;
      } finally {
        delete inFlightProfileRef.current[uid];
      }
    })();

    inFlightProfileRef.current[uid] = promise;
    return promise;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) setAuthError(error.message);
      const activeSession = data?.session || null;
      setSession(activeSession);
      setUser(activeSession?.user || null);
      if (activeSession?.user) {
        await loadUserProfile(activeSession.user.id).catch(() => {});
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        await loadUserProfile(nextSession.user.id).catch(() => {});
      } else {
        setProfile(null);
        setRoleProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [loadUserProfile]);

  const signUp = async ({
    email,
    password,
    fullName,
    phone,
    role = 'customer',
    serviceCity = '',
    headline = '',
    extraMetadata = {},
  }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Please add your project keys to .env first.');
    }
    const safeRole = role === 'professional' ? 'professional' : 'customer';
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${safeRole === 'professional' ? '/pro/login' : '/login'}`,
        data: {
          role: safeRole,
          full_name: fullName,
          phone,
          service_city: serviceCity,
          headline,
          ...extraMetadata,
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async ({ email, password, expectedRole }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Please add your project keys to .env first.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const loadedProfile = await loadUserProfile(data.user.id);
    if (!loadedProfile) {
      await supabase.auth.signOut();
      throw new Error('Account profile was not found. Please contact support or verify database triggers.');
    }
    if (!loadedProfile.is_active) {
      await supabase.auth.signOut();
      throw new Error('This account has been suspended by an administrator.');
    }
    if (expectedRole && loadedProfile.role !== expectedRole) {
      await supabase.auth.signOut();
      throw new Error(
        `This account is registered as "${loadedProfile.role}". Please use the ${loadedProfile.role} login portal.`
      );
    }
    return { user: data.user, profile: loadedProfile };
  };

  const requestPasswordReset = async (email) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Please add your project keys to .env first.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setRoleProfile(null);
  };

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      return loadUserProfile(user.id);
    }
    return null;
  }, [user, loadUserProfile]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        roleProfile,
        loading,
        authError,
        isConfigured: isSupabaseConfigured,
        signUp,
        signIn,
        signOut,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
