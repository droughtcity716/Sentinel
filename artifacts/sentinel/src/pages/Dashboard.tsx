import { useState } from "react";
import { Link } from "wouter";
import { 
  useGetDashboardSummary,
  useGetWorkQueue,
  useGetUpcomingDeadlines,
  useGetMissingDocumentation
} from "@workspace/api-client-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PriorityBadge, AccumulationBar } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Briefcase, AlertTriangle, DollarSign, FileWarning, Clock, FileText, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const COLORS = ['#0f172a', '#f59e0b', '#64748b', '#e2e8f0', '#ef4444', '#10b981', '#3b82f6'];

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: workQueue, isLoading: isLoadingQueue } = useGetWorkQueue();
  const { data: deadlines, isLoading: isLoadingDeadlines } = useGetUpcomingDeadlines();
  const { data: missingDocs, isLoading: isLoadingDocs } = useGetMissingDocumentation();

  if (isLoadingSummary) {
    return (
      <div className="p-6 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">Command Center</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-16 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Command Center</h1>
        <div className="text-sm text-slate-500 font-medium">Last updated: Just now</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        <MetricCard title="Active Cases" value={summary?.activeCases} icon={Briefcase} trend="+3 this week" />
        <MetricCard title="Near Threshold" value={summary?.claimsNearThreshold} icon={AlertTriangle} trend="Action required" intent="warning" />
        <MetricCard title="Expected Reimb." value={formatCurrency(summary?.expectedReimbursement)} icon={DollarSign} trend="Pipeline" />
        <MetricCard title="Outstanding Reimb." value={formatCurrency(summary?.outstandingReimbursement)} icon={DollarSign} trend="Overdue" intent="danger" />
        <MetricCard title="High Risk Renewals" value={summary?.highRiskRenewals} icon={FileWarning} trend="Next 90 days" intent="warning" />
        <MetricCard title="Missing Docs" value={summary?.missingDocumentationCount} icon={FileText} trend="Blocking reimbursements" />
        <MetricCard title="Open Tasks" value={summary?.openTasksCount} icon={CheckCircle2} trend="Assigned to you" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 shadow-sm border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle>Reimbursement Pipeline</CardTitle>
            <CardDescription>Monthly claims and reimbursements (YTD)</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {summary?.monthlyClaimsData && summary.monthlyClaimsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthlyClaimsData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis 
                    yAxisId="left" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }} 
                    tickFormatter={(val) => `$${(val/1000)}k`} 
                  />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip 
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    formatter={(value: number, name: string) => [
                      name === 'totalPaid' ? formatCurrency(value) : value, 
                      name === 'totalPaid' ? 'Total Paid' : 'Cases'
                    ]} 
                  />
                  <Bar yAxisId="left" dataKey="totalPaid" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  <Bar yAxisId="right" dataKey="caseCount" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">No claim data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle>Active Cases by Condition</CardTitle>
            <CardDescription>Top cost drivers across all policies</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {summary?.casesByCondition && summary.casesByCondition.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.casesByCondition}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="count"
                  >
                    {summary.casesByCondition.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number, name: string, props: any) => [
                      `${value} cases (${formatCurrency(props.payload.totalAmount)})`, 
                      props.payload.condition
                    ]}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">No condition data available</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>Priority Work Queue</CardTitle>
            <CardDescription>Cases requiring immediate coordinator attention</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingQueue ? (
              <Skeleton className="h-40 w-full" />
            ) : workQueue && workQueue.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case / Member</TableHead>
                    <TableHead>Employer</TableHead>
                    <TableHead>Accumulation</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Next Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workQueue.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link href={`/cases/${item.caseId}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline block">
                          {item.memberName}
                        </Link>
                        <div className="text-xs text-slate-500 mt-1"><PriorityBadge priority={item.priority} className="text-[10px] px-1.5 py-0 shadow-none h-4" /></div>
                      </TableCell>
                      <TableCell className="text-sm">{item.employerName}</TableCell>
                      <TableCell>
                        <div className="w-[120px]">
                          <AccumulationBar percent={item.percentToDeductible} />
                        </div>
                      </TableCell>
                      <TableCell><StatusBadge status={item.status} /></TableCell>
                      <TableCell className="text-sm max-w-[200px] truncate" title={item.nextAction}>
                        {item.nextAction || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-slate-500">No priority items in your queue.</div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" /> Upcoming Deadlines
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingDeadlines ? (
                <Skeleton className="h-32 w-full" />
              ) : deadlines && deadlines.length > 0 ? (
                <div className="space-y-4">
                  {deadlines.slice(0, 5).map(d => (
                    <div key={d.id} className="flex flex-col gap-1 border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                      <div className="flex justify-between items-start">
                        <Link href={`/cases/${d.caseId}`} className="font-medium text-sm text-slate-900 hover:underline">
                          {d.description}
                        </Link>
                        <span className={cn(
                          "text-xs font-semibold px-2 py-0.5 rounded-sm",
                          d.daysUntilDue <= 3 ? "bg-red-100 text-red-700" : 
                          d.daysUntilDue <= 7 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
                        )}>
                          {d.daysUntilDue} days
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex justify-between">
                        <span>{d.employerName}</span>
                        <span>{formatDate(d.dueDate)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-slate-500 text-center py-4">No upcoming deadlines</div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileWarning className="h-4 w-4 text-amber-500" /> Missing Documentation
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingDocs ? (
                <Skeleton className="h-32 w-full" />
              ) : missingDocs && missingDocs.length > 0 ? (
                <div className="space-y-4">
                  {missingDocs.slice(0, 4).map(m => (
                    <div key={m.caseId} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                      <div className="flex justify-between items-start mb-1">
                        <Link href={`/cases/${m.caseId}`} className="font-medium text-sm text-slate-900 hover:underline">
                          {m.memberName}
                        </Link>
                        <span className="text-xs text-slate-500">{m.daysOpen} days open</span>
                      </div>
                      <div className="text-xs text-slate-600 mb-1">{m.employerName}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {m.missingDocs.map((doc, i) => (
                          <span key={i} className="text-[10px] bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded">
                            {doc}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-slate-500 text-center py-4">No missing documentation</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, trend, intent = "neutral" }: any) {
  return (
    <Card className="shadow-sm border-slate-200">
      <CardContent className="p-4 flex flex-col justify-between h-full min-h-[110px]">
        <div className="flex justify-between items-start">
          <div className="text-sm font-medium text-slate-500 leading-tight">{title}</div>
          <Icon className={cn(
            "h-4 w-4", 
            intent === "warning" ? "text-amber-500" : 
            intent === "danger" ? "text-red-500" : 
            "text-slate-400"
          )} />
        </div>
        <div className="mt-2">
          <div className="text-2xl font-bold text-slate-900">{value ?? "-"}</div>
          <div className="text-xs text-slate-500 mt-1">{trend}</div>
        </div>
      </CardContent>
    </Card>
  );
}
