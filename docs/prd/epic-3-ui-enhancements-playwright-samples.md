# Epic 3: UI Enhancements & Playwright Sample Endpoints

## Epic Goal

Improve the application's user interface with navigation, theming, and error fixes while demonstrating advanced Playwright automation capabilities through sample endpoints that showcase file downloads and form interactions.

## Epic Description

### Existing System Context:

- **Current relevant functionality:** Next.js application with endpoint management UI, script execution engine, and basic Playwright integration
- **Technology stack:** Next.js 14, TypeScript, Shadcn UI, Supabase, Playwright MCP
- **Integration points:** Existing endpoint CRUD system, script execution engine, file download handler

### Enhancement Details:

- **What's being added/changed:** 
  - Enhanced UI with navigation breadcrumbs and dark/light/system theme support
  - Fixed UI errors across all endpoint management pages
  - Sample endpoints demonstrating advanced Playwright automation patterns
  - Enhanced templates leveraging Playwright MCP capabilities

- **How it integrates:** 
  - UI enhancements build on existing Shadcn components
  - Sample endpoints utilize existing script execution infrastructure
  - Templates extend current endpoint creation workflow

- **Success criteria:** 
  - All pages render without errors
  - Theme switching works seamlessly
  - Sample endpoints successfully demonstrate Playwright automation
  - Templates improve endpoint creation efficiency

## Stories

### Story 3.1: UI/UX Improvements & Error Fixes
**Description:** Implement navigation breadcrumbs, theme switching (dark/light/system), and fix all UI rendering errors across endpoint management pages (list, new, edit).
- Add breadcrumb navigation component
- Implement theme provider and switcher
- Audit and fix UI errors on all pages
- Ensure consistent styling and layout

### Story 3.2: JavaScript-Initiated File Download Sample Endpoint
**Description:** Create a sample endpoint using Playwright to automate JavaScript-initiated file downloads from testpages.eviltester.com.
- Navigate to test site and trigger JS download
- Capture downloaded file content
- Create endpoint that returns the downloaded file
- Test and verify file retrieval

### Story 3.3: HTML Form Automation Sample Endpoint
**Description:** Create a sample endpoint demonstrating form automation with parameterized inputs and JSON responses.
- Automate form submission with dynamic inputs
- Pass parameters from API consumer to Playwright script
- Return form results as structured JSON
- Test with various input combinations

### Story 3.4: Enhanced Playwright Templates
**Description:** Create reusable Playwright MCP templates for common automation patterns.
- Develop templates for file downloads
- Create form interaction templates
- Build navigation pattern templates
- Document template usage

## Compatibility Requirements

- [x] Existing APIs remain unchanged
- [x] Database schema changes are backward compatible
- [x] UI changes follow existing Shadcn patterns
- [x] Performance impact is minimal
- [x] Existing endpoints continue to function

## Risk Mitigation

- **Primary Risk:** UI theme changes affecting existing component styling
- **Mitigation:** Use CSS variables and theme provider pattern to isolate changes
- **Rollback Plan:** Theme changes can be disabled via feature flag; sample endpoints are additive and can be deleted

## Definition of Done

- [ ] All stories completed with acceptance criteria met
- [ ] Existing functionality verified through testing
- [ ] Integration points working correctly
- [ ] Documentation updated appropriately
- [ ] No regression in existing features
- [ ] Sample endpoints successfully callable via API
- [ ] Theme switching works across all pages
- [ ] No console errors on any endpoint management page

## Technical Notes

### Playwright MCP Requirements:
- Use Playwright MCP for all browser automation
- Navigate by clicking links, not direct URL navigation
- Properly handle file downloads and return content
- Support parameterized script execution

### Sample Endpoint Details:

**JavaScript File Download:**
- URL: https://testpages.eviltester.com/styled/index.html
- Action: Click "JavaScript Initiated File Downloads" → "Fetch From Server as Data Object"
- Expected: Return downloaded text file content

**HTML Form Example:**
- URL: https://testpages.eviltester.com/styled/index.html  
- Action: Click "HTML Form Example" → Input credentials → Submit
- Expected: Return form results as JSON

## Story Manager Handoff:

"Please develop detailed user stories for this brownfield epic. Key considerations:

- This is an enhancement to an existing Next.js/TypeScript system with Playwright MCP integration
- Integration points: Existing endpoint CRUD, script execution engine, file download handler
- Existing patterns to follow: Shadcn UI components, Next.js app router, TypeScript strict mode
- Critical compatibility requirements: All existing endpoints must continue functioning, no breaking API changes
- Each story must include verification that existing functionality remains intact

The epic should maintain system integrity while delivering improved UI/UX and demonstrating advanced Playwright automation capabilities."