# Script Utilities Documentation

## Available Utilities in Script Context

All utilities are available via `context.utils` within your scripts.

### Core Utilities

#### `sleep(ms: number): Promise<void>`
Pause execution for specified milliseconds.
```javascript
await context.utils.sleep(1000); // Wait 1 second
```

#### `log(message: string): void`
Log messages that will be captured in execution logs.
```javascript
context.utils.log('Processing started');
```

### Data Transformation Utilities

#### `parseJSON(text: string): any`
Safely parse JSON string to object.
```javascript
const data = context.utils.parseJSON('{"name": "test"}');
```

#### `stringifyJSON(obj: any, pretty?: boolean): string`
Convert object to JSON string.
```javascript
const json = context.utils.stringifyJSON({name: 'test'}, true);
```

#### `base64Encode(text: string): string`
Encode text to base64.
```javascript
const encoded = context.utils.base64Encode('Hello World');
```

#### `base64Decode(encoded: string): string`
Decode base64 to text.
```javascript
const decoded = context.utils.base64Decode('SGVsbG8gV29ybGQ=');
```

#### `formatDate(date: Date | string, format?: string): string`
Format dates with various options.
Formats: 'ISO', 'UTC', 'DATE', 'TIME', 'LOCALE'
```javascript
const formatted = context.utils.formatDate(new Date(), 'ISO');
```

#### `parseCSV(text: string, delimiter?: string): any[][]`
Parse CSV text into array of arrays.
```javascript
const rows = context.utils.parseCSV('name,age\nJohn,30');
```

#### `extractNumbers(text: string): number[]`
Extract all numbers from text.
```javascript
const numbers = context.utils.extractNumbers('Price: $19.99, Quantity: 5');
// Returns: [19.99, 5]
```

#### `sanitizeHTML(html: string): string`
Remove dangerous HTML elements and attributes.
```javascript
const clean = context.utils.sanitizeHTML('<div onclick="alert()">Text</div>');
// Returns: '<div>Text</div>'
```

## Security Notes

- Network access is blocked except through `context.page` (Playwright)
- File system access is completely blocked
- Node.js globals like `require`, `fs`, `process` are not available
- Use only the provided utilities and Playwright page for operations