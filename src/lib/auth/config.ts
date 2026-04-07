import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        // A API é chamada no cliente (LoginForm) e os tokens chegam prontos aqui
        accessToken:    { label: 'Access Token',   type: 'text' },
        refreshToken:   { label: 'Refresh Token',  type: 'text' },
        userId:         { label: 'User ID',         type: 'text' },
        userEmail:      { label: 'User Email',      type: 'email' },
        userName:       { label: 'User Name',       type: 'text' },
        userType:       { label: 'User Type',       type: 'text' },
        onboarding:     { label: 'Onboarding',      type: 'text' },
        contractorId:   { label: 'Contractor ID',   type: 'text' },
        profileType:    { label: 'Profile Type',    type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.accessToken || !credentials?.userId) return null;

        const onboarding = credentials.onboarding
          ? JSON.parse(credentials.onboarding)
          : { isPending: false, nextStep: null };

        return {
          id: credentials.userId,
          email: credentials.userEmail ?? '',
          name: credentials.userName ?? credentials.userEmail ?? '',
          accessToken: credentials.accessToken,
          refreshToken: credentials.refreshToken ?? '',
          userType: credentials.userType || null,
          contractorId: (credentials as Record<string, string>).contractorId || null,
          profileType: ((credentials as Record<string, string>).profileType as 'residential' | 'business') || null,
          onboarding,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // Login inicial
      if (user) {
        token.id = user.id;
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.userType = user.userType;
        token.contractorId = user.contractorId;
        token.profileType = user.profileType;
        token.onboarding = user.onboarding;
      }
      // Atualização explícita via update() no cliente
      if (trigger === 'update' && session) {
        if (session.userType !== undefined) token.userType = session.userType || null;
        if (session.onboarding !== undefined) token.onboarding = session.onboarding;
        if (session.contractorId !== undefined) token.contractorId = session.contractorId;
        if (session.profileType !== undefined) token.profileType = session.profileType;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;
      session.user.userType = token.userType;
      session.user.contractorId = token.contractorId;
      session.user.profileType = token.profileType;
      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.onboarding = token.onboarding;
      return session;
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },

  secret: process.env.NEXTAUTH_SECRET,
};
