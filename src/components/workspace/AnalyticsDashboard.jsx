import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { addDays, formatShort, todayISO } from '@/lib/date';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthProvider';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import GlassCard from '@/components/ui/GlassCard';
import { BarChart as BarChartIcon, TrendingUp, CalendarDays, CheckCircle2, ListTodo, Award, ArrowLeft } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Legend
} from 'recharts';
import { containerVariants, itemVariants } from '@/lib/animations';

export default function AnalyticsDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30days'); // '7days', '30days', 'all'

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      setLoading(true);
      const { data } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: true });
      
      if (data) setNotes(data);
      setLoading(false);
    }
    fetchData();
  }, [user]);

  const filteredNotes = useMemo(() => {
    if (timeRange === 'all') return notes;
    const days = timeRange === '30days' ? 30 : 7;
    const cutoff = addDays(todayISO(), -days);
    return notes.filter(n => n.date >= cutoff);
  }, [notes, timeRange]);

  const stats = useMemo(() => {
    let totalCompleted = 0;
    let totalPending = 0;
    let projectCounts = {};

    filteredNotes.forEach(note => {
      const updates = note.updates || [];
      totalCompleted += updates.filter(u => u.done).length;
      totalPending += updates.filter(u => !u.done && u.text.trim()).length;

      if (note.project) {
        projectCounts[note.project] = (projectCounts[note.project] || 0) + updates.filter(u => u.done).length;
      }
    });

    const completionRate = totalCompleted + totalPending > 0 
      ? Math.round((totalCompleted / (totalCompleted + totalPending)) * 100) 
      : 0;

    const topProject = Object.keys(projectCounts).reduce((a, b) => projectCounts[a] > projectCounts[b] ? a : b, 'None');

    return { totalCompleted, totalPending, completionRate, topProject };
  }, [filteredNotes]);

  const chartData = useMemo(() => {
    // Group by day for the chart
    return filteredNotes.map(note => {
      const updates = note.updates || [];
      return {
        date: formatShort(note.date),
        completed: updates.filter(u => u.done).length,
        pending: updates.filter(u => !u.done && u.text.trim()).length,
      };
    });
  }, [filteredNotes]);

  if (loading) {
    return (
      <div className="flex h-full min-h-screen items-center justify-center p-8 bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-3">
              Insights
            </h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              What got finished, and what is still open.
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium shadow-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>
          </motion.div>
        </div>

        {/* Top Stats Row */}
        <motion.div 
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={itemVariants} className="h-full">
            <GlassCard noAnimation className="p-6 border border-border rounded-3xl h-full flex items-center">
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Finished</p>
                  <h3 className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{stats.totalCompleted}</h3>
                </div>
              </div>
            </GlassCard>
          </motion.div>
          <motion.div variants={itemVariants} className="h-full">
            <GlassCard noAnimation className="p-6 border border-border rounded-3xl h-full flex items-center">
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Still open</p>
                  <h3 className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{stats.totalPending}</h3>
                </div>
              </div>
            </GlassCard>
          </motion.div>
          <motion.div variants={itemVariants} className="h-full">
            <GlassCard noAnimation className="p-6 border border-border rounded-3xl h-full flex items-center">
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Completion rate</p>
                  <h3 className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{stats.completionRate}%</h3>
                </div>
              </div>
            </GlassCard>
          </motion.div>
          <motion.div variants={itemVariants} className="h-full">
            <GlassCard noAnimation className="p-6 border border-border rounded-3xl h-full flex items-center">
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Most work on</p>
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">{stats.topProject}</h3>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </motion.div>

        {/* Main Chart */}
        <motion.div initial={false}>
          <GlassCard noAnimation className="border border-border p-6 rounded-3xl">
            <div className="mb-8">
              <h2 className="text-xl font-medium text-slate-900 dark:text-slate-100 tracking-tight">Tasks by day</h2>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }} 
                    dy={10} 
                  />
                  <YAxis allowDecimals={false} width={28} 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'var(--color-accent)' }} 
                    contentStyle={{ borderRadius: '10px', background: 'var(--color-card)', border: '1px solid var(--color-border)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" iconSize={8} formatter={(name) => <span className="text-sm text-muted-foreground">{name}</span>} wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="completed" name="Finished" fill="var(--color-blue-500)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="pending" name="Still open" fill="var(--color-slate-300)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
