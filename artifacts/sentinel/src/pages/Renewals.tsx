import { useState } from "react";
import { Link } from "wouter";
import { useListRenewals } from "@workspace/api-client-react";
import { formatCurrency, formatDate, formatPercent } from "@/lib/utils";
import { RiskBadge, StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, TrendingUp, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Renewals() {
  const [riskFilter, setRiskFilter] = useState<string>("all");

  const { data: renewals, isLoading } = useListRenewals({
    riskLevel: riskFilter !== "all" ? riskFilter : undefined,
  });

  const highRiskCount = renewals?.filter(r => r.riskLevel === 'High').length || 0;
  const inProgressCount = renewals?.filter(r => r.status === 'In Progress' || r.status === 'Pending').length || 0;
  const completedCount = renewals?.filter(r => r.status === 'Completed').length || 0;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Renewals</h1>
        <p className="text-slate-500 mt-1">Upcoming stop-loss renewals and risk assessment</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-red-700 flex justify-between">
              High Risk Renewals <ShieldAlert className="h-4 w-4" />
            </div>
            <div className="text-3xl font-bold text-red-800 mt-2">{highRiskCount}</div>
          </CardContent>
        </Card>
        <Card className="bg-amber-50 border-amber-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-amber-700 flex justify-between">
              In Progress <TrendingUp className="h-4 w-4" />
            </div>
            <div className="text-3xl font-bold text-amber-800 mt-2">{inProgressCount}</div>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50 border-emerald-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-emerald-700 flex justify-between">
              Completed <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="text-3xl font-bold text-emerald-800 mt-2">{completedCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
          <div className="font-semibold text-slate-900">Renewal Pipeline (Next 90 Days)</div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-slate-50 border-slate-200">
                <div className="flex items-center gap-2"><Filter className="h-3 w-3" /> <SelectValue placeholder="Risk Level" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risks</SelectItem>
                <SelectItem value="High">High Risk</SelectItem>
                <SelectItem value="Medium">Medium Risk</SelectItem>
                <SelectItem value="Low">Low Risk</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Employer</TableHead>
                <TableHead>Renewal Date</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead className="text-right">Loss Ratio</TableHead>
                <TableHead className="text-right">Active Large Cases</TableHead>
                <TableHead className="text-right">Current / Proposed Ded.</TableHead>
                <TableHead className="text-right">Est. Increase</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  </TableRow>
                ))
              ) : renewals?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                    No upcoming renewals found.
                  </TableCell>
                </TableRow>
              ) : (
                renewals?.map((r) => (
                  <TableRow key={r.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <Link href={`/employers/${r.employerId}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline">
                        {r.employerName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{formatDate(r.renewalDate)}</TableCell>
                    <TableCell><RiskBadge level={r.riskLevel} /></TableCell>
                    <TableCell className="text-right">
                      <span className={`font-medium ${r.lossRatio > 100 ? 'text-red-600' : r.lossRatio > 80 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {formatPercent(r.lossRatio)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm">{r.activeLargeCases || 0}</TableCell>
                    <TableCell className="text-right">
                      <div className="text-slate-500 text-xs line-through">{formatCurrency(r.currentDeductible)}</div>
                      <div className="font-medium text-sm">{formatCurrency(r.proposedDeductible)}</div>
                    </TableCell>
                    <TableCell className="text-right font-medium text-slate-900">
                      {r.projectedIncrease ? `+${r.projectedIncrease}%` : '-'}
                    </TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
