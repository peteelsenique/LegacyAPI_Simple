# Project File Structure

```
app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints/
│   │   │       ├── route.ts           # GET all, POST new
│   │   │       └── [id]/
│   │   │           └── route.ts       # GET one, PUT, DELETE
│   │   ├── endpoints/
│   │   │   ├── page.tsx              # List all endpoints
│   │   │   ├── new/
│   │   │   │   └── page.tsx          # Create new endpoint
│   │   │   └── [id]/
│   │   │       └── page.tsx          # Edit endpoint
│   │   ├── logs/
│   │   │   └── page.tsx              # Execution logs
│   │   ├── layout.tsx                # Main layout with nav
│   │   └── page.tsx                  # Dashboard/home
│   ├── components/
│   │   ├── ui/                       # Shadcn UI components
│   │   ├── endpoint-form.tsx         # Endpoint editor form
│   │   ├── endpoint-list.tsx         # Endpoints table
│   │   ├── script-editor.tsx         # Monaco wrapper
│   │   └── navigation.tsx            # App navigation
│   ├── lib/
│   │   ├── supabase.ts              # Supabase client
│   │   ├── playwright-executor.ts    # Script execution
│   │   └── utils.ts                 # Helper functions
│   └── types/
│       └── index.ts                  # TypeScript types
```
