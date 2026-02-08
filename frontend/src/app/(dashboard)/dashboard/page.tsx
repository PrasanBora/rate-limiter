'use client';

import Link from 'next/link';
import { FolderOpen, Key, Shield, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const stats = [
  {
    title: 'Projects',
    value: '\u2014',
    description: 'Active projects',
    icon: FolderOpen,
  },
  {
    title: 'API Keys',
    value: '\u2014',
    description: 'Issued keys',
    icon: Key,
  },
  {
    title: 'Rules',
    value: '\u2014',
    description: 'Rate limit rules',
    icon: Shield,
  },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {user?.name ?? user?.email ?? 'there'}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here&apos;s an overview of your rate limiting setup.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Get Started section */}
      <Card>
        <CardHeader>
          <CardTitle>Get Started</CardTitle>
          <CardDescription>
            Create your first project to start protecting your APIs with rate
            limiting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/projects/new">
              <Plus className="mr-2 size-4" />
              Create Project
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
