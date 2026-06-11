import { useParams } from "wouter";
import { useGetEmployerSummary } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Users, Briefcase, FileWarning } from "lucide-react";

export default function EmployerDetail() {
  const { id } = useParams<{ id: string }>();
  const employerId = parseInt(id || "0", 10);

  const { data: summary, isLoading } = useGetEmployerSummary(employerId, { 
    query: { enabled: !!employerId } 
  });

  if (isLoading) {
    return <div className="p-6"><Skeleton className="h-[400px] w-full" /></div>;
  }

  if (!summary) {
    return <div className="p-6 text-center text-slate-500">Employer not found</div>;
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{summary.employerName}</h1>
          <p className="text-slate-500 mt-1">Employer Summary & Policies</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-slate-500 flex justify-between">
              Covered Lives <Users className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{summary.coveredLives}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-slate-500 flex justify-between">
              Active Cases <Briefcase className="h-4 w-4" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{summary.activeCases}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-slate-500 flex justify-between">
              Expected Reimb. <DollarSign className="h-4 w-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{formatCurrency(summary.totalReimbursementExpected)}</div>
            <div className="text-xs text-emerald-600 mt-1">Rec: {formatCurrency(summary.totalReimbursementReceived)}</div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="text-sm font-medium text-red-700 flex justify-between">
              Outstanding Reimb. <DollarSign className="h-4 w-4 text-red-400" />
            </div>
            <div className="text-2xl font-bold text-red-800 mt-2">{formatCurrency(summary.outstandingReimbursement)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white">
          <CardTitle className="text-base">Active Policies</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Carrier / Policy #</TableHead>
                <TableHead className="text-right">Specific Ded.</TableHead>
                <TableHead className="text-right">Aggregate Ded.</TableHead>
                <TableHead>Basis / Year</TableHead>
                <TableHead>Effective Dates</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.policies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                    No active policies found.
                  </TableCell>
                </TableRow>
              ) : (
                summary.policies.map((p) => (
                  <TableRow key={p.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <div className="text-sm font-medium text-slate-900">{p.carrierName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{p.policyNumber}</div>
                      {p.lasers && (
                        <div className="text-xs text-amber-600 mt-1 font-medium bg-amber-50 inline-block px-1 rounded">Has Lasers</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(p.specificDeductible)}</TableCell>
                    <TableCell className="text-right text-slate-600">{formatCurrency(p.aggregateDeductible)}</TableCell>
                    <TableCell>
                      <div className="text-sm">{p.contractBasis}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{p.policyYear}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{formatDate(p.effectiveDate)}</div>
                      <div className="text-xs text-slate-500 mt-0.5">to {formatDate(p.terminationDate)}</div>
                    </TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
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
