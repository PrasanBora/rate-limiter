'use client';

import {
  Rocket,
  Server,
  Code2,
  Table,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CodeBlock } from '@/components/code-block';

const curlExample = `curl -X POST http://localhost:3000/v1/limit/check \\
  -H "Content-Type: application/json" \\
  -H "X-Api-Key: YOUR_API_KEY" \\
  -d '{
    "route": "/api/users",
    "method": "GET",
    "source_ip": "192.168.1.100"
  }'`;

const nodeExample = `const response = await fetch('http://localhost:3000/v1/limit/check', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Api-Key': 'YOUR_API_KEY',
  },
  body: JSON.stringify({
    route: '/api/users',
    method: 'GET',
    source_ip: req.ip,
  }),
});

const { data } = await response.json();

if (data.decision === 'deny') {
  return res.status(429).json({ error: 'Rate limited' });
}`;

const pythonExample = `import requests

response = requests.post(
    "http://localhost:3000/v1/limit/check",
    headers={"X-Api-Key": "YOUR_API_KEY"},
    json={
        "route": "/api/users",
        "method": "GET",
        "source_ip": request.remote_addr,
    },
)

data = response.json()["data"]

if data["decision"] == "deny":
    abort(429)`;

const requestBodyExample = `{
  "route": "/api/users",
  "method": "GET",
  "source_ip": "192.168.1.100",
  "user_id": "user_abc123"
}`;

const responseExample = `{
  "success": true,
  "data": {
    "decision": "allow",
    "remaining": 98,
    "retry_after_ms": null,
    "matched_rule": "Default rate limit",
    "rate_limit_headers": {
      "X-RateLimit-Limit": "100",
      "X-RateLimit-Remaining": "98",
      "X-RateLimit-Reset": "1700000060"
    }
  }
}`;

const responseFields = [
  {
    field: 'decision',
    type: 'string',
    description:
      'Either "allow" or "deny". Indicates whether the request should be permitted.',
  },
  {
    field: 'remaining',
    type: 'number',
    description:
      'The number of requests remaining in the current window before rate limiting kicks in.',
  },
  {
    field: 'retry_after_ms',
    type: 'number | null',
    description:
      'Milliseconds until the client can retry. Only present when the decision is "deny".',
  },
  {
    field: 'matched_rule',
    type: 'string | null',
    description:
      'The name of the rate limit rule that was matched for this request.',
  },
  {
    field: 'rate_limit_headers',
    type: 'object',
    description:
      'Standard rate limit headers (X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset) to forward to your clients.',
  },
];

export default function DocsPage() {
  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Integration Guide
        </h1>
        <p className="mt-1 text-muted-foreground">
          Learn how to integrate rate limiting into your API.
        </p>
      </div>

      {/* Section 1: Quick Start */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Rocket className="size-5 text-muted-foreground" />
            <CardTitle>Quick Start</CardTitle>
          </div>
          <CardDescription>
            Get up and running in three simple steps.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            <li className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                1
              </span>
              <div>
                <p className="font-medium">Create a project</p>
                <p className="text-sm text-muted-foreground">
                  Head to the Projects page and create a new project for your
                  API. Each project has its own set of rate limit rules and API
                  keys.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                2
              </span>
              <div>
                <p className="font-medium">Generate an API key</p>
                <p className="text-sm text-muted-foreground">
                  Inside your project, generate an API key. This key
                  authenticates your rate limit check requests. Store it
                  securely -- it is only shown once.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                3
              </span>
              <div>
                <p className="font-medium">Call the check endpoint</p>
                <p className="text-sm text-muted-foreground">
                  Before processing each incoming request, call the{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                    POST /v1/limit/check
                  </code>{' '}
                  endpoint. If the decision is{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                    deny
                  </code>
                  , respond with a 429 status.
                </p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>

      {/* Section 2: API Endpoint */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Server className="size-5 text-muted-foreground" />
            <CardTitle>API Endpoint</CardTitle>
          </div>
          <CardDescription>
            The primary endpoint for rate limit checks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-3">
            <Badge>POST</Badge>
            <code className="font-mono text-sm">/v1/limit/check</code>
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Headers</h3>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-2 text-left font-medium">Header</th>
                    <th className="px-4 py-2 text-left font-medium">Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="px-4 py-2 font-mono text-xs">
                      Content-Type
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      application/json
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-mono text-xs">X-Api-Key</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      Your project API key
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Request Body</h3>
            <CodeBlock code={requestBodyExample} language="json" />
            <div className="mt-3 overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-2 text-left font-medium">Field</th>
                    <th className="px-4 py-2 text-left font-medium">Type</th>
                    <th className="px-4 py-2 text-left font-medium">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="px-4 py-2 font-mono text-xs">route</td>
                    <td className="px-4 py-2 text-muted-foreground">string</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      The API route being accessed (required)
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="px-4 py-2 font-mono text-xs">method</td>
                    <td className="px-4 py-2 text-muted-foreground">string</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      HTTP method: GET, POST, PUT, DELETE, etc. (required)
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="px-4 py-2 font-mono text-xs">source_ip</td>
                    <td className="px-4 py-2 text-muted-foreground">string</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      The client&apos;s IP address (required)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-mono text-xs">user_id</td>
                    <td className="px-4 py-2 text-muted-foreground">string</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      Optional user identifier for per-user rate limiting
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Response</h3>
            <CodeBlock code={responseExample} language="json" />
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Code Examples */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Code2 className="size-5 text-muted-foreground" />
            <CardTitle>Code Examples</CardTitle>
          </div>
          <CardDescription>
            Copy-paste examples in your preferred language.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="curl">
            <TabsList>
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="nodejs">Node.js</TabsTrigger>
              <TabsTrigger value="python">Python</TabsTrigger>
            </TabsList>
            <TabsContent value="curl" className="mt-4">
              <CodeBlock code={curlExample} language="bash" />
            </TabsContent>
            <TabsContent value="nodejs" className="mt-4">
              <CodeBlock code={nodeExample} language="javascript" />
            </TabsContent>
            <TabsContent value="python" className="mt-4">
              <CodeBlock code={pythonExample} language="python" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Section 4: Response Fields */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Table className="size-5 text-muted-foreground" />
            <CardTitle>Response Fields</CardTitle>
          </div>
          <CardDescription>
            Detailed explanation of each field in the response.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium">Field</th>
                  <th className="px-4 py-3 text-left font-medium">Type</th>
                  <th className="px-4 py-3 text-left font-medium">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody>
                {responseFields.map((row, index) => (
                  <tr
                    key={row.field}
                    className={
                      index < responseFields.length - 1 ? 'border-b' : ''
                    }
                  >
                    <td className="px-4 py-3 font-mono text-xs">
                      {row.field}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {row.type}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
