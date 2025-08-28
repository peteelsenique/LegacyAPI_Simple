import { Template } from '../types';

/**
 * Authentication Flow Template
 * Automates login and authentication workflows
 */
export const authenticationTemplate: Template = {
  id: 'authentication',
  name: 'Authentication Flow',
  description: 'Handle login and authentication workflows with session management',
  category: 'authentication',
  returnType: 'json',
  timeout: 30000,
  parameters: [
    {
      name: 'loginUrl',
      type: 'string',
      required: true,
      description: 'The URL of the login page',
      validation: {
        pattern: '^https?://.+'
      }
    },
    {
      name: 'credentials',
      type: 'object',
      required: true,
      description: 'Login credentials object',
      default: {
        username: '',
        password: ''
      }
    },
    {
      name: 'selectors',
      type: 'object',
      required: false,
      description: 'Custom selectors for login form fields',
      default: {
        usernameField: '#username, #email, input[name="username"], input[name="email"], input[type="email"]',
        passwordField: '#password, input[name="password"], input[type="password"]',
        submitButton: 'button[type="submit"], input[type="submit"], button:has-text("Login"), button:has-text("Sign in")'
      }
    },
    {
      name: 'successIndicator',
      type: 'string',
      required: false,
      description: 'Selector or text indicating successful login',
      default: null
    },
    {
      name: 'mfaConfig',
      type: 'object',
      required: false,
      description: 'Multi-factor authentication configuration',
      default: null
    },
    {
      name: 'postLoginUrl',
      type: 'string',
      required: false,
      description: 'URL to navigate to after successful login',
      default: null
    },
    {
      name: 'sessionCheck',
      type: 'boolean',
      required: false,
      description: 'Check if already logged in before attempting login',
      default: true
    },
    {
      name: 'timeout',
      type: 'number',
      required: false,
      description: 'Maximum time for login process',
      default: 30000,
      validation: {
        min: 5000,
        max: 120000
      }
    }
  ],
  script: `
// Authentication Flow Automation Script
async function authenticate(page) {
  const loginUrl = "{{loginUrl}}";
  const credentials = {{credentials}};
  const selectors = {{selectors}} || {};
  const successIndicator = {{successIndicator}} ? "{{successIndicator}}" : null;
  const mfaConfig = {{mfaConfig}};
  const postLoginUrl = {{postLoginUrl}} ? "{{postLoginUrl}}" : null;
  const sessionCheck = {{sessionCheck}};
  const timeout = {{timeout}};

  const result = {
    authenticated: false,
    sessionData: {},
    cookies: [],
    errors: []
  };

  try {
    // Navigate to login page
    await page.goto(loginUrl, { waitUntil: 'networkidle', timeout });

    // Check if already logged in
    if (sessionCheck && successIndicator) {
      try {
        // Quick check for success indicator
        const alreadyLoggedIn = await page.$(successIndicator) !== null;
        if (alreadyLoggedIn) {
          result.authenticated = true;
          result.sessionData.alreadyAuthenticated = true;
          
          // Get session cookies
          result.cookies = await page.context().cookies();
          
          return {
            success: true,
            data: result
          };
        }
      } catch (e) {
        // Not logged in, continue with login process
      }
    }

    // Find and fill username/email field
    const usernameSelector = selectors.usernameField || '#username, #email, input[type="email"]';
    let usernameField = null;
    
    // Try multiple strategies to find username field
    const usernameSelectorsList = usernameSelector.split(',').map(s => s.trim());
    for (const sel of usernameSelectorsList) {
      try {
        const field = await page.$(sel);
        if (field) {
          usernameField = sel;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!usernameField) {
      throw new Error('Username/email field not found');
    }

    await page.fill(usernameField, credentials.username || credentials.email || '');

    // Find and fill password field
    const passwordSelector = selectors.passwordField || '#password, input[type="password"]';
    let passwordField = null;
    
    const passwordSelectorsList = passwordSelector.split(',').map(s => s.trim());
    for (const sel of passwordSelectorsList) {
      try {
        const field = await page.$(sel);
        if (field) {
          passwordField = sel;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!passwordField) {
      throw new Error('Password field not found');
    }

    await page.fill(passwordField, credentials.password || '');

    // Find and click submit button
    const submitSelector = selectors.submitButton || 'button[type="submit"]';
    let submitButton = null;
    
    const submitSelectorsList = submitSelector.split(',').map(s => s.trim());
    for (const sel of submitSelectorsList) {
      try {
        const button = await page.$(sel);
        if (button) {
          submitButton = sel;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!submitButton) {
      throw new Error('Submit button not found');
    }

    // Submit the form and wait for navigation
    const [response] = await Promise.all([
      page.waitForNavigation({ timeout, waitUntil: 'networkidle' }).catch(() => null),
      page.click(submitButton)
    ]);

    // Wait a bit for any redirects or async operations
    await page.waitForTimeout(2000);

    // Handle MFA if configured
    if (mfaConfig && mfaConfig.enabled) {
      try {
        // Check if MFA page is shown
        const mfaSelector = mfaConfig.codeFieldSelector || '#mfa-code, #otp, input[name="code"]';
        const mfaField = await page.$(mfaSelector);
        
        if (mfaField) {
          if (mfaConfig.code) {
            // Fill MFA code if provided
            await page.fill(mfaSelector, mfaConfig.code);
            
            const mfaSubmitSelector = mfaConfig.submitSelector || 'button[type="submit"]';
            await page.click(mfaSubmitSelector);
            
            await page.waitForNavigation({ timeout: 10000, waitUntil: 'networkidle' }).catch(() => null);
          } else {
            result.errors.push('MFA required but no code provided');
            result.sessionData.mfaRequired = true;
          }
        }
      } catch (e) {
        result.errors.push(\`MFA handling failed: \${e.message}\`);
      }
    }

    // Check for successful login
    let loginSuccess = false;
    
    if (successIndicator) {
      try {
        // Try as selector first
        const element = await page.$(successIndicator);
        if (element) {
          loginSuccess = true;
        } else {
          // Try as text content
          const textFound = await page.locator(\`text=\${successIndicator}\`).count() > 0;
          loginSuccess = textFound;
        }
      } catch (e) {
        // Check by URL change
        const currentUrl = page.url();
        loginSuccess = currentUrl !== loginUrl;
      }
    } else {
      // No success indicator, check if we're still on login page
      const currentUrl = page.url();
      loginSuccess = currentUrl !== loginUrl;
    }

    // Check for error messages
    const errorSelectors = [
      '.error-message', '.alert-danger', '.login-error',
      '[role="alert"]', '.invalid-feedback', '.error'
    ];
    
    for (const errorSel of errorSelectors) {
      try {
        const errorElement = await page.$(errorSel);
        if (errorElement) {
          const errorText = await errorElement.textContent();
          if (errorText) {
            result.errors.push(errorText.trim());
          }
        }
      } catch (e) {
        // Continue checking other selectors
      }
    }

    result.authenticated = loginSuccess && result.errors.length === 0;

    // Navigate to post-login URL if specified and login was successful
    if (result.authenticated && postLoginUrl) {
      await page.goto(postLoginUrl, { waitUntil: 'networkidle' });
    }

    // Collect session data
    if (result.authenticated) {
      result.sessionData = {
        currentUrl: page.url(),
        pageTitle: await page.title(),
        timestamp: new Date().toISOString()
      };
      
      // Get cookies for session persistence
      result.cookies = await page.context().cookies();
      
      // Extract any user info if visible
      try {
        const userInfoSelectors = [
          '.username', '.user-name', '.user-email',
          '[data-testid="username"]', '.profile-name'
        ];
        
        for (const sel of userInfoSelectors) {
          const element = await page.$(sel);
          if (element) {
            const text = await element.textContent();
            if (text) {
              result.sessionData.userInfo = text.trim();
              break;
            }
          }
        }
      } catch (e) {
        // User info extraction is optional
      }
    }

    return {
      success: result.authenticated,
      data: result
    };
  } catch (error) {
    return {
      success: false,
      error: {
        message: \`Authentication failed: \${error.message}\`,
        code: 'AUTH_ERROR'
      },
      data: result
    };
  }
}

// Execute the authentication
return await authenticate(page);
`,
  documentation: `
## Authentication Flow Template

This template handles login and authentication workflows. It supports:
- Automatic field detection for username/password
- Session checking to avoid redundant logins
- Multi-factor authentication (MFA) handling
- Error detection and reporting
- Cookie extraction for session persistence
- Post-login navigation

### Parameters

- **loginUrl** (required): The login page URL
- **credentials** (required): Object with username/email and password
- **selectors**: Custom selectors for form fields
- **successIndicator**: Element or text indicating successful login
- **mfaConfig**: Configuration for MFA if required
- **postLoginUrl**: URL to navigate after login
- **sessionCheck**: Check if already logged in
- **timeout**: Maximum time for login process

### Credentials Object

\`\`\`javascript
{
  "username": "user@example.com",  // or "email"
  "password": "securePassword123"
}
\`\`\`

### MFA Configuration

\`\`\`javascript
{
  "enabled": true,
  "code": "123456",  // Optional: provide code
  "codeFieldSelector": "#mfa-code",
  "submitSelector": "#verify-button"
}
\`\`\`

### Example Usage

\`\`\`javascript
{
  "loginUrl": "https://app.example.com/login",
  "credentials": {
    "email": "user@example.com",
    "password": "myPassword123"
  },
  "successIndicator": ".dashboard",
  "postLoginUrl": "https://app.example.com/dashboard"
}
\`\`\`

### Best Practices

1. Use secure credential management (don't hardcode)
2. Implement proper error handling
3. Test with various login form layouts
4. Handle MFA when required
5. Store cookies for session reuse
6. Implement logout functionality separately

### Security Notes

- Never log credentials in production
- Use environment variables for sensitive data
- Implement rate limiting for login attempts
- Handle account lockout scenarios
- Clear sensitive data after use
`,
  examples: [
    {
      title: 'Basic login',
      description: 'Simple username/password login',
      parameters: {
        loginUrl: 'https://app.example.com/login',
        credentials: {
          username: 'testuser',
          password: 'password123'
        },
        successIndicator: '.welcome-message'
      }
    },
    {
      title: 'Login with custom selectors',
      description: 'Login with specific field selectors',
      parameters: {
        loginUrl: 'https://app.example.com/auth',
        credentials: {
          email: 'user@example.com',
          password: 'securePass'
        },
        selectors: {
          usernameField: '#login-email',
          passwordField: '#login-password',
          submitButton: '#login-submit'
        },
        successIndicator: '[data-testid="user-menu"]'
      }
    },
    {
      title: 'Login with MFA',
      description: 'Handle multi-factor authentication',
      parameters: {
        loginUrl: 'https://secure.example.com/login',
        credentials: {
          username: 'secure.user',
          password: 'StrongPassword123!'
        },
        mfaConfig: {
          enabled: true,
          codeFieldSelector: '#totp-code',
          submitSelector: '#verify-mfa'
        },
        successIndicator: '.authenticated-content'
      }
    }
  ]
};