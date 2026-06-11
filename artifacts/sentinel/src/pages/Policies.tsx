import { useState } from "react";
import { Link } from "wouter";
import { useListPolicies } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Policies() {
  const [search, setSearch] = useState("");

  const { data: policies, isLoading } = useListPolicies();

  const filteredPolicies = policies?.filter(p => 
    !search || 
    p.employerName.toLowerCase().includes(search.toLowerCase()) ||
    p.carrierName.toLowerCase().includes(search.toLowerCase()) ||
    p.policyNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Policies</h1>
        <p className="text-slate-500 mt-1">Stop-loss policy contracts and deductibles</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
          <div className="flex flex-1 w-full sm:max-w-sm relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by employer, carrier, or policy #..." 
              className="pl-9 bg-slate-50 border-slate-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Employer</TableHead>
                <TableHead>Carrier / Policy #</TableHead>
                <TableHead className="text-right">Specific Ded.</TableHead>
                <TableHead className="text-right">Aggregate Ded.</TableHead>
                <TableHead>Basis / Year</TableHead>
                <TableHead>Effective Dates</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : filteredPolicies?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                    No policies found matching your search.
                  </TableCell>
                </TableRow>
              ) : (
                filteredPolicies?.map((p) => (
                  <TableRow key={p.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <Link href={`/employers/${p.employerId}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline">
                        {p.employerName}
                      </Link>
                      {p.lasers && (
                        <div className="text-xs text-amber-600 mt-1 font-medium bg-amber-50 inline-block px-1 rounded">Has Lasers</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-slate-900">{p.carrierName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{p.policyNumber}</div>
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
