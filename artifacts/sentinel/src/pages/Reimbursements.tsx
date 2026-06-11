import { useState } from "react";
import { Link } from "wouter";
import { useListReimbursements, useGetReimbursementSummary } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Reimbursements() {
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: summary, isLoading: isLoadingSummary } = useGetReimbursementSummary();
  const { data: reimbursements, isLoading } = useListReimbursements({
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Reimbursements</h1>
        <p className="text-slate-500 mt-1">Track stop-loss carrier payments and outstanding balances</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-slate-500 flex justify-between">
              Expected <DollarSign className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : formatCurrency(summary?.totalExpected || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-blue-700 flex justify-between">
              Submitted <DollarSign className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-blue-800 mt-2">
              {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : formatCurrency(summary?.totalSubmitted || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50 border-emerald-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-emerald-700 flex justify-between">
              Received <DollarSign className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-emerald-800 mt-2">
              {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : formatCurrency(summary?.totalReceived || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-red-700 flex justify-between">
              Outstanding <DollarSign className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-red-800 mt-2">
              {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : formatCurrency(summary?.totalOutstanding || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
          <div className="font-semibold text-slate-900">Reimbursement Pipeline</div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-slate-50 border-slate-200">
                <div className="flex items-center gap-2"><Filter className="h-3 w-3" /> <SelectValue placeholder="Status" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Expected">Expected</SelectItem>
                <SelectItem value="Submitted">Submitted</SelectItem>
                <SelectItem value="Partial">Partial</SelectItem>
                <SelectItem value="Received">Received</SelectItem>
                <SelectItem value="Disputed">Disputed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Case / Member</TableHead>
                <TableHead>Employer / Carrier</TableHead>
                <TableHead className="text-right">Expected</TableHead>
                <TableHead className="text-right">Submitted</TableHead>
                <TableHead className="text-right">Received</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  </TableRow>
                ))
              ) : reimbursements?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                    No reimbursements found.
                  </TableCell>
                </TableRow>
              ) : (
                reimbursements?.map((r) => (
                  <TableRow key={r.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <Link href={`/cases/${r.caseId}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline">
                        {r.memberName}
                      </Link>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">{r.caseNumber}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-slate-900">{r.employerName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{r.carrierName || '-'}</div>
                    </TableCell>
                    <TableCell className="text-right text-slate-600 font-medium">{formatCurrency(r.expectedAmount)}</TableCell>
                    <TableCell className="text-right text-blue-600">{formatCurrency(r.submittedAmount)}</TableCell>
                    <TableCell className="text-right text-emerald-600">{formatCurrency(r.receivedAmount)}</TableCell>
                    <TableCell className="text-right font-bold text-red-600">{formatCurrency(r.outstandingAmount)}</TableCell>
                    <TableCell>
                      <div className="text-xs text-slate-600">Sub: {formatDate(r.submittedDate)}</div>
                      {r.receivedDate && <div className="text-xs text-slate-500 mt-0.5">Rec: {formatDate(r.receivedDate)}</div>}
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
