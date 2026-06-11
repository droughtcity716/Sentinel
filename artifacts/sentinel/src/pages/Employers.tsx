import { useState } from "react";
import { Link } from "wouter";
import { useListEmployers } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Employers() {
  const [search, setSearch] = useState("");

  const { data: employers, isLoading } = useListEmployers({
    search: search || undefined,
  });

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Employers</h1>
        <p className="text-slate-500 mt-1">Manage self-funded groups and stop-loss policies</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
          <div className="flex flex-1 w-full sm:max-w-sm relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search employers by name or industry..." 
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
                <TableHead>Employer Name</TableHead>
                <TableHead>Industry / State</TableHead>
                <TableHead className="text-right">Covered Lives</TableHead>
                <TableHead className="text-right">Active Cases</TableHead>
                <TableHead>Effective Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : employers?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                    No employers found matching your search.
                  </TableCell>
                </TableRow>
              ) : (
                employers?.map((e) => (
                  <TableRow key={e.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <Link href={`/employers/${e.id}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline">
                        {e.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{e.industry}</div>
                      <div className="text-xs text-slate-500">{e.state}</div>
                    </TableCell>
                    <TableCell className="text-right font-medium">{e.coveredLives.toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={e.activeCaseCount && e.activeCaseCount > 0 ? "default" : "secondary"} className={e.activeCaseCount && e.activeCaseCount > 0 ? "bg-slate-900" : ""}>
                        {e.activeCaseCount || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{formatDate(e.effectiveDate)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={e.status === 'Active' ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-600 border-slate-200"}>
                        {e.status || 'Active'}
                      </Badge>
                    </TableCell>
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
