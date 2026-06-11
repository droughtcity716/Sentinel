import { useState } from "react";
import { 
  useGetMonthlyLargeClaimantsReport, 
  useGetReimbursementPipelineReport, 
  useGetRenewalPlanningReport 
} from "@workspace/api-client-react";
import { formatCurrency, formatPercent, formatDate } from "@/lib/utils";
import { RiskBadge, StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Reports() {
  const [activeTab, setActiveTab] = useState("claimants");

  const { data: claimantsReport, isLoading: isLoadingClaimants } = useGetMonthlyLargeClaimantsReport({});
  const { data: pipelineReport, isLoading: isLoadingPipeline } = useGetReimbursementPipelineReport();
  const { data: renewalsReport, isLoading: isLoadingRenewals } = useGetRenewalPlanningReport();

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Reports</h1>
        <p className="text-slate-500 mt-1">Operational analytics and financial reporting</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-100/50 mb-6">
          <TabsTrigger value="claimants" className="data-[state=active]:bg-white">Large Claimants</TabsTrigger>
          <TabsTrigger value="pipeline" className="data-[state=active]:bg-white">Reimbursement Pipeline</TabsTrigger>
          <TabsTrigger value="renewals" className="data-[state=active]:bg-white">Renewal Planning</TabsTrigger>
        </TabsList>

        <TabsContent value="claimants" className="m-0 border-none outline-none space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <div className="text-sm font-medium text-slate-500">Report Month</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {isLoadingClaimants ? <Skeleton className="h-8 w-24" /> : `${claimantsReport?.month} ${claimantsReport?.year}`}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <div className="text-sm font-medium text-slate-500">Total Claimants</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {isLoadingClaimants ? <Skeleton className="h-8 w-16" /> : claimantsReport?.totalClaimants}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <div className="text-sm font-medium text-slate-500">Total Paid (Month)</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {isLoadingClaimants ? <Skeleton className="h-8 w-32" /> : formatCurrency(claimantsReport?.totalPaid || 0)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white">
              <CardTitle className="text-base">Large Claimant Detail</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Employer</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead className="text-right">Accumulation</TableHead>
                  <TableHead className="text-right">% to Ded.</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingClaimants ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-24 w-full" /></TableCell></TableRow>
                ) : claimantsReport?.claimants.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No data</TableCell></TableRow>
                ) : (
                  claimantsReport?.claimants.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{row.memberName}</TableCell>
                      <TableCell>{row.employerName}</TableCell>
                      <TableCell>{row.conditionType}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.currentAccumulation)}</TableCell>
                      <TableCell className="text-right font-medium">
                        <span className={row.percentToDeductible > 100 ? "text-red-600" : ""}>
                          {row.percentToDeductible.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell><StatusBadge status={row.status} /></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="pipeline" className="m-0 border-none outline-none space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4"><div className="text-sm font-medium text-slate-500">Expected</div><div className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(pipelineReport?.totalExpected || 0)}</div></CardContent>
            </Card>
            <Card className="bg-blue-50 border-blue-100">
              <CardContent className="p-4"><div className="text-sm font-medium text-blue-700">Submitted</div><div className="text-2xl font-bold text-blue-800 mt-1">{formatCurrency(pipelineReport?.totalSubmitted || 0)}</div></CardContent>
            </Card>
            <Card className="bg-emerald-50 border-emerald-100">
              <CardContent className="p-4"><div className="text-sm font-medium text-emerald-700">Received</div><div className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(pipelineReport?.totalReceived || 0)}</div></CardContent>
            </Card>
            <Card className="bg-red-50 border-red-100">
              <CardContent className="p-4"><div className="text-sm font-medium text-red-700">Outstanding</div><div className="text-2xl font-bold text-red-800 mt-1">{formatCurrency(pipelineReport?.totalOutstanding || 0)}</div></CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white">
              <CardTitle className="text-base">Carrier Pipeline Summary</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Carrier Name</TableHead>
                  <TableHead className="text-right">Cases</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Submitted</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingPipeline ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-24 w-full" /></TableCell></TableRow>
                ) : pipelineReport?.pipeline.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No data</TableCell></TableRow>
                ) : (
                  pipelineReport?.pipeline.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-slate-900">{row.carrierName}</TableCell>
                      <TableCell className="text-right">{row.caseCount}</TableCell>
                      <TableCell className="text-right text-slate-600">{formatCurrency(row.expectedAmount)}</TableCell>
                      <TableCell className="text-right text-blue-600">{formatCurrency(row.submittedAmount)}</TableCell>
                      <TableCell className="text-right text-emerald-600">{formatCurrency(row.receivedAmount)}</TableCell>
                      <TableCell className="text-right font-medium text-red-600">{formatCurrency(row.outstandingAmount)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="renewals" className="m-0 border-none outline-none space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4"><div className="text-sm font-medium text-slate-500">Renewals (Next 90 Days)</div><div className="text-2xl font-bold text-slate-900 mt-1">{renewalsReport?.renewalsNext90Days || 0}</div></CardContent>
            </Card>
            <Card className="bg-red-50 border-red-100">
              <CardContent className="p-4"><div className="text-sm font-medium text-red-700">High Risk Renewals</div><div className="text-2xl font-bold text-red-800 mt-1">{renewalsReport?.highRiskCount || 0}</div></CardContent>
            </Card>
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4"><div className="text-sm font-medium text-slate-500">Avg Loss Ratio</div><div className="text-2xl font-bold text-slate-900 mt-1">{formatPercent(renewalsReport?.avgLossRatio || 0)}</div></CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white">
              <CardTitle className="text-base">Upcoming Renewals</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Employer</TableHead>
                  <TableHead>Renewal Date</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead className="text-right">Loss Ratio</TableHead>
                  <TableHead className="text-right">Est. Increase</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingRenewals ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-24 w-full" /></TableCell></TableRow>
                ) : renewalsReport?.renewals.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No data</TableCell></TableRow>
                ) : (
                  renewalsReport?.renewals.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-slate-900">{r.employerName}</TableCell>
                      <TableCell>{formatDate(r.renewalDate)}</TableCell>
                      <TableCell><RiskBadge level={r.riskLevel} /></TableCell>
                      <TableCell className="text-right">{formatPercent(r.lossRatio)}</TableCell>
                      <TableCell className="text-right">{r.projectedIncrease ? `+${r.projectedIncrease}%` : '-'}</TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
