'use client';

import { useState, useCallback } from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface CodeBlockProps {
  code: string;
  language?: string;
}

export function CodeBlock({ code, language }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  }, [code]);

  return (
    <div className="relative group">
      <div className="overflow-x-auto rounded-lg bg-zinc-950 text-zinc-100 dark:bg-zinc-900">
        {language && (
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
            <span className="text-xs font-medium text-zinc-400">
              {language}
            </span>
          </div>
        )}
        <pre className={cn('p-4 text-sm leading-relaxed', language && 'pt-3')}>
          <code className="font-mono">{code}</code>
        </pre>
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        className={cn(
          'absolute right-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800',
          language ? 'top-1.5' : 'top-2',
          'opacity-0 group-hover:opacity-100 transition-opacity',
        )}
        onClick={handleCopy}
        aria-label="Copy code"
      >
        {copied ? (
          <Check className="size-3.5" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </Button>
    </div>
  );
}
