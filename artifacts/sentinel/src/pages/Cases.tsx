import { useState } from "react";
import { Link } from "wouter";
import { useListCases } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PriorityBadge, AccumulationBar } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, Plus, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Cases() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  const { data: cases, isLoading } = useListCases({
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    priority: priorityFilter !== "all" ? priorityFilter : undefined,
  });

  const activeCount = cases?.filter(c => c.status === "Active").length || 0;
  const criticalCount = cases?.filter(c => c.priority === "Critical").length || 0;
  const totalExposure = cases?.reduce((sum, c) => sum + c.estimatedMaxExposure, 0) || 0;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Cases</h1>
          <p className="text-slate-500 mt-1">Manage large claimants and stop-loss notifications</p>
        </div>
        <Button className="bg-slate-900 hover:bg-slate-800 text-white">
          <Plus className="h-4 w-4 mr-2" /> New Case
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4">
            <div className="text-sm font-medium text-slate-500">Total Active Cases</div>
            <div className="text-3xl font-bold text-slate-900 mt-1">{activeCount}</div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4">
            <div className="text-sm font-medium text-red-600">Critical Priority</div>
            <div className="text-3xl font-bold text-red-700 mt-1">{criticalCount}</div>
          </CardContent>
        </Card>
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4">
            <div className="text-sm font-medium text-slate-500">Total Est. Exposure</div>
            <div className="text-3xl font-bold text-slate-900 mt-1">{formatCurrency(totalExposure)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
          <div className="flex flex-1 w-full sm:max-w-sm relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search member, employer, case #..." 
              className="pl-9 bg-slate-50 border-slate-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px] bg-slate-50 border-slate-200">
                <div className="flex items-center gap-2"><Filter className="h-3 w-3" /> <SelectValue placeholder="Status" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
                <SelectItem value="Appealing">Appealing</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-[150px] bg-slate-50 border-slate-200">
                <div className="flex items-center gap-2"><Filter className="h-3 w-3" /> <SelectValue placeholder="Priority" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[100px]">Case #</TableHead>
                <TableHead>Member / Condition</TableHead>
                <TableHead>Employer</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Accumulation / Specific</TableHead>
                <TableHead className="w-[200px]">Next Action</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : cases?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                    No cases found matching your filters.
                  </TableCell>
                </TableRow>
              ) : (
                cases?.map((c) => (
                  <TableRow key={c.id} className="hover:bg-slate-50/50">
                    <TableCell className="font-mono text-xs text-slate-500">
                      <Link href={`/cases/${c.id}`} className="hover:text-amber-600 hover:underline">
                        {c.caseNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/cases/${c.id}`} className="font-medium text-slate-900 hover:text-amber-600 hover:underline block">
                        {c.memberName}
                      </Link>
                      <div className="text-xs text-slate-500 mt-0.5">{c.conditionType}</div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Link href={`/employers/${c.employerId}`} className="hover:text-amber-600 hover:underline">
                        {c.employerName}
                      </Link>
                    </TableCell>
                    <TableCell><PriorityBadge priority={c.priority} /></TableCell>
                    <TableCell>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium">{formatCurrency(c.currentAccumulation)}</span>
                        <span className="text-slate-500">{formatCurrency(c.specificDeductible)}</span>
                      </div>
                      <AccumulationBar percent={c.percentToDeductible} />
                    </TableCell>
                    <TableCell>
                      <div className="text-sm truncate max-w-[180px]" title={c.nextAction || ""}>
                        {c.nextAction || "-"}
                      </div>
                      {c.nextActionDate && (
                        <div className="text-xs text-amber-600 mt-0.5 font-medium">Due: {formatDate(c.nextActionDate)}</div>
                      )}
                    </TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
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
