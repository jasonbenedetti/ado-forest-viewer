import { computed, inject, Injectable, signal } from '@angular/core';
import type { AccountInfo, PublicClientApplication } from '@azure/msal-browser';
import { AppConfigService } from '@services/app-config.service';

const PLACEHOLDER_GUID = '00000000-0000-0000-0000-000000000000';

@Injectable({ providedIn: 'root' })
export class AdoAuthService {
  private readonly appConfigService = inject(AppConfigService);

  private msalInstance: PublicClientApplication | null = null;
  private msalInitPromise: Promise<PublicClientApplication> | null = null;

  readonly activeAccount = signal<AccountInfo | null>(null);
  readonly isBusy = signal<boolean>(false);
  readonly authError = signal<string | null>(null);

  readonly isConfigured = computed(() => {
    const entra = this.appConfigService.config().entra;
    if (!entra) {
      return false;
    }
    const tenantId = entra.tenantId?.trim() ?? '';
    const clientId = entra.clientId?.trim() ?? '';
    return (
      tenantId.length > 0 &&
      clientId.length > 0 &&
      tenantId !== PLACEHOLDER_GUID &&
      clientId !== PLACEHOLDER_GUID
    );
  });

  readonly isAuthenticated = computed(() => this.activeAccount() !== null);

  readonly userDisplayName = computed(
    () => this.activeAccount()?.name || this.activeAccount()?.username || null
  );

  readonly userEmail = computed(() => this.activeAccount()?.username || null);

  async restoreSession(): Promise<boolean> {
    if (!this.isConfigured() || typeof window === 'undefined') {
      return false;
    }
    try {
      const msal = await this.ensureInitialized();
      const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
      if (account) {
        msal.setActiveAccount(account);
        this.activeAccount.set(account);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async signIn(): Promise<boolean> {
    this.authError.set(null);
    if (!this.isConfigured()) {
      this.authError.set(
        'Entra ID is not configured. Add tenantId and clientId to public/app-config.json.'
      );
      return false;
    }

    this.isBusy.set(true);
    try {
      const msal = await this.ensureInitialized();
      const scope = this.appConfigService.config().adoTokenScope;
      const result = await msal.loginPopup({
        scopes: [scope],
        prompt: 'select_account',
      });
      if (result.account) {
        msal.setActiveAccount(result.account);
        this.activeAccount.set(result.account);
        return true;
      }
      return false;
    } catch (err) {
      this.authError.set(this.formatError(err));
      return false;
    } finally {
      this.isBusy.set(false);
    }
  }

  async getAccessToken(): Promise<string> {
    const msal = await this.ensureInitialized();
    const scope = this.appConfigService.config().adoTokenScope;
    let account: AccountInfo | null = msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;

    if (!account) {
      const signedIn = await this.signIn();
      if (!signedIn) {
        throw new Error(this.authError() ?? 'Sign-in cancelled.');
      }
      account = msal.getActiveAccount();
    }

    if (!account) {
      throw new Error('No signed-in Entra account available.');
    }

    try {
      const silent = await msal.acquireTokenSilent({
        scopes: [scope],
        account,
      });
      return silent.accessToken;
    } catch (err) {
      const { InteractionRequiredAuthError } = await import('@azure/msal-browser');
      if (err instanceof InteractionRequiredAuthError) {
        const interactive = await msal.acquireTokenPopup({
          scopes: [scope],
          account,
        });
        if (interactive.account) {
          msal.setActiveAccount(interactive.account);
          this.activeAccount.set(interactive.account);
        }
        return interactive.accessToken;
      }
      throw err;
    }
  }

  async signOut(): Promise<void> {
    this.authError.set(null);
    if (!this.msalInstance) {
      this.activeAccount.set(null);
      return;
    }

    this.isBusy.set(true);
    try {
      const account = this.activeAccount() ?? undefined;
      await this.msalInstance.logoutPopup({ account });
      this.activeAccount.set(null);
    } catch (err) {
      this.authError.set(this.formatError(err));
    } finally {
      this.isBusy.set(false);
    }
  }

  private ensureInitialized(): Promise<PublicClientApplication> {
    if (this.msalInitPromise) {
      return this.msalInitPromise;
    }

    const entra = this.appConfigService.config().entra;
    if (!entra) {
      return Promise.reject(new Error('Entra ID config is missing.'));
    }

    const redirectUri =
      entra.redirectUri || (typeof window !== 'undefined' ? window.location.origin : '');

    this.msalInitPromise = import('@azure/msal-browser').then(async ({ PublicClientApplication }) => {
      const instance = new PublicClientApplication({
        auth: {
          clientId: entra.clientId,
          authority: `https://login.microsoftonline.com/${entra.tenantId}`,
          redirectUri,
        },
        cache: {
          cacheLocation: 'sessionStorage',
        },
      });
      this.msalInstance = instance;
      await instance.initialize();
      const redirectResult = await instance.handleRedirectPromise();
      const account =
        redirectResult?.account ??
        instance.getActiveAccount() ??
        instance.getAllAccounts()[0] ??
        null;
      if (account) {
        instance.setActiveAccount(account);
        this.activeAccount.set(account);
      }
      return instance;
    });

    return this.msalInitPromise;
  }

  private formatError(err: unknown): string {
    if (err instanceof Error) {
      return err.message;
    }
    return String(err);
  }
}
