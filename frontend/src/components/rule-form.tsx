'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import type { Rule } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const ruleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  routePattern: z.string().min(1, 'Route pattern is required'),
  httpMethod: z.string().min(1, 'HTTP method is required'),
  matchSource: z.enum(['ip', 'user_id', 'ip_user', 'global']),
  maxTokens: z.number().min(1, 'Must be at least 1'),
  refillRate: z.number().min(1, 'Must be at least 1'),
  refillIntervalMs: z.number().min(100, 'Must be at least 100ms'),
  priority: z.number().int(),
  isEnabled: z.boolean(),
});

type RuleFormValues = z.infer<typeof ruleSchema>;

interface RuleFormProps {
  projectId: string;
  rule?: Rule;
  onSuccess: () => void;
}

export function RuleForm({ projectId, rule, onSuccess }: RuleFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditMode = !!rule;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RuleFormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      name: rule?.name ?? '',
      routePattern: rule?.routePattern ?? '*',
      httpMethod: rule?.httpMethod ?? 'ANY',
      matchSource: rule?.matchSource ?? 'ip',
      maxTokens: rule?.maxTokens ?? 100,
      refillRate: rule?.refillRate ?? 10,
      refillIntervalMs: rule?.refillIntervalMs ?? 60000,
      priority: rule?.priority ?? 0,
      isEnabled: rule?.isEnabled ?? true,
    },
  });

  const onSubmit = async (data: RuleFormValues) => {
    setIsSubmitting(true);
    try {
      if (isEditMode) {
        await api.patch(`/v1/projects/${projectId}/rules/${rule.id}`, data);
        toast.success('Rule updated successfully');
      } else {
        await api.post(`/v1/projects/${projectId}/rules`, data);
        toast.success('Rule created successfully');
      }
      onSuccess();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save rule';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEditMode ? 'Edit Rule' : 'New Rule'}</CardTitle>
        <CardDescription>
          {isEditMode
            ? 'Update the rate limiting rule configuration.'
            : 'Configure a new rate limiting rule for this project.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-6"
        >
          {/* Name */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g., Default Rate Limit"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-destructive text-sm">{errors.name.message}</p>
            )}
          </div>

          {/* Route Pattern + HTTP Method */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="routePattern">Route Pattern</Label>
              <Input
                id="routePattern"
                placeholder="e.g., /api/v1/*"
                aria-invalid={!!errors.routePattern}
                {...register('routePattern')}
              />
              {errors.routePattern && (
                <p className="text-destructive text-sm">
                  {errors.routePattern.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label>HTTP Method</Label>
              <Controller
                name="httpMethod"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ANY">ANY</SelectItem>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="PATCH">PATCH</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.httpMethod && (
                <p className="text-destructive text-sm">
                  {errors.httpMethod.message}
                </p>
              )}
            </div>
          </div>

          {/* Match Source */}
          <div className="flex flex-col gap-2">
            <Label>Match Source</Label>
            <Controller
              name="matchSource"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select match source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ip">IP Address</SelectItem>
                    <SelectItem value="user_id">User ID</SelectItem>
                    <SelectItem value="ip_user">IP + User ID</SelectItem>
                    <SelectItem value="global">Global</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.matchSource && (
              <p className="text-destructive text-sm">
                {errors.matchSource.message}
              </p>
            )}
          </div>

          {/* Rate Limiting Parameters */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="maxTokens">Max Tokens</Label>
              <Input
                id="maxTokens"
                type="number"
                min={1}
                aria-invalid={!!errors.maxTokens}
                {...register('maxTokens', { valueAsNumber: true })}
              />
              {errors.maxTokens && (
                <p className="text-destructive text-sm">
                  {errors.maxTokens.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="refillRate">Refill Rate</Label>
              <Input
                id="refillRate"
                type="number"
                min={1}
                aria-invalid={!!errors.refillRate}
                {...register('refillRate', { valueAsNumber: true })}
              />
              {errors.refillRate && (
                <p className="text-destructive text-sm">
                  {errors.refillRate.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="refillIntervalMs">Refill Interval (ms)</Label>
              <Input
                id="refillIntervalMs"
                type="number"
                min={100}
                aria-invalid={!!errors.refillIntervalMs}
                {...register('refillIntervalMs', { valueAsNumber: true })}
              />
              {errors.refillIntervalMs && (
                <p className="text-destructive text-sm">
                  {errors.refillIntervalMs.message}
                </p>
              )}
            </div>
          </div>

          {/* Priority */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="priority">Priority</Label>
            <Input
              id="priority"
              type="number"
              aria-invalid={!!errors.priority}
              {...register('priority', { valueAsNumber: true })}
            />
            <p className="text-muted-foreground text-xs">
              Higher priority rules are evaluated first. Default is 0.
            </p>
            {errors.priority && (
              <p className="text-destructive text-sm">
                {errors.priority.message}
              </p>
            )}
          </div>

          {/* Enabled toggle */}
          <div className="flex items-center gap-3">
            <Controller
              name="isEnabled"
              control={control}
              render={({ field }) => (
                <Switch
                  id="isEnabled"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Label htmlFor="isEnabled">Enabled</Label>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEditMode
                ? isSubmitting
                  ? 'Saving...'
                  : 'Save Changes'
                : isSubmitting
                  ? 'Creating...'
                  : 'Create Rule'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
