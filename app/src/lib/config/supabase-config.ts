/**
 * Supabase configuration management
 * Centralizes environment variable access per coding standards
 */

interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceKey?: string;
}

class SupabaseConfigManager {
  private static instance: SupabaseConfigManager;
  private config: SupabaseConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): SupabaseConfig {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_KEY;

    if (!url) {
      throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable');
    }

    if (!anonKey) {
      throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable');
    }

    return {
      url,
      anonKey,
      serviceKey,
    };
  }

  public static getInstance(): SupabaseConfigManager {
    if (!SupabaseConfigManager.instance) {
      SupabaseConfigManager.instance = new SupabaseConfigManager();
    }
    return SupabaseConfigManager.instance;
  }

  public getConfig(): SupabaseConfig {
    return this.config;
  }

  public getUrl(): string {
    return this.config.url;
  }

  public getAnonKey(): string {
    return this.config.anonKey;
  }

  public getServiceKey(): string | undefined {
    return this.config.serviceKey;
  }
}

export const supabaseConfig = SupabaseConfigManager.getInstance();