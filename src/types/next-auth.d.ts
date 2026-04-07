import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface User {
    id: string;
    accessToken?: string;
    refreshToken?: string;
    userType?: string | null;
    contractorId?: string | null;
    profileType?: 'residential' | 'business' | null;
    onboarding?: {
      isPending: boolean;
      nextStep: string | null;
    };
  }

  interface Session {
    accessToken?: string;
    refreshToken?: string;
    onboarding?: {
      isPending: boolean;
      nextStep: string | null;
    };
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      userType?: string | null;
      contractorId?: string | null;
      profileType?: 'residential' | 'business' | null;
      /** Alias de contractorId para quando userType === 'provider' */
      providerId?: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    accessToken?: string;
    refreshToken?: string;
    userType?: string | null;
    contractorId?: string | null;
    profileType?: 'residential' | 'business' | null;
    onboarding?: {
      isPending: boolean;
      nextStep: string | null;
    };
  }
}
