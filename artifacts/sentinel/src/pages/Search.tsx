import { useState } from "react";
import { Link } from "wouter";
import { useGlobalSearch } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PriorityBadge } from "@/components/ui/badges";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search as SearchIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Search() {
  const [q, setQ] = useState("");
  const searchParams = new URLSearchParams(window.location.search);
  const query = searchParams.get("q") || "";

  const { data: results, isLoading } = useGlobalSearch({ q: query }, { query: { enabled: !!query } });

  const totalResults = results 
    ? results.employers.length + results.members.length + results.cases.length + results.carriers.length 
    : 0;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Search Results</h1>
        <p className="text-slate-500 mt-1">
          {query ? `Found ${totalResults} results for "${query}"` : "Enter a search term above"}
        </p>
      </div>

      {!query ? (
        <Card className="border-slate-200 shadow-sm bg-slate-50">
          <CardContent className="h-64 flex flex-col items-center justify-center text-slate-500">
            <SearchIcon className="h-10 w-10 text-slate-300 mb-4" />
            <p>Use the global search bar at the top to find records</p>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="cases" className="w-full">
          <TabsList className="bg-slate-100/50 mb-4">
            <TabsTrigger value="cases" className="data-[state=active]:bg-white">
              Cases ({results?.cases.length || 0})
            </TabsTrigger>
            <TabsTrigger value="members" className="data-[state=active]:bg-white">
              Members ({results?.members.length || 0})
            </TabsTrigger>
            <TabsTrigger value="employers" className="data-[state=active]:bg-white">
              Employers ({results?.employers.length || 0})
            </TabsTrigger>
            <TabsTrigger value="carriers" className="data-[state=active]:bg-white">
              Carriers ({results?.carriers.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cases" className="m-0 border-none outline-none">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Employer</TableHead>
                    <TableHead>Accumulation</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : results?.cases.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center text-slate-500">No cases found</TableCell></TableRow>
                  ) : (
                    results?.cases.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <Link href={`/cases/${c.id}`} className="font-mono text-sm hover:text-amber-600 hover:underline">{c.caseNumber}</Link>
                        </TableCell>
                        <TableCell className="font-medium">{c.memberName}</TableCell>
                        <TableCell>{c.employerName}</TableCell>
                        <TableCell>{formatCurrency(c.currentAccumulation)}</TableCell>
                        <TableCell><StatusBadge status={c.status} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="members" className="m-0 border-none outline-none">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Member Name</TableHead>
                    <TableHead>Employer</TableHead>
                    <TableHead>DOB</TableHead>
                    <TableHead>Gender</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : results?.members.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="h-24 text-center text-slate-500">No members found</TableCell></TableRow>
                  ) : (
                    results?.members.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.firstName} {m.lastName}</TableCell>
                        <TableCell>{m.employerName}</TableCell>
                        <TableCell>{formatDate(m.dateOfBirth)}</TableCell>
                        <TableCell>{m.gender}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="employers" className="m-0 border-none outline-none">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Employer Name</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead className="text-right">Covered Lives</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : results?.employers.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="h-24 text-center text-slate-500">No employers found</TableCell></TableRow>
                  ) : (
                    results?.employers.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell>
                          <Link href={`/employers/${e.id}`} className="font-medium hover:text-amber-600 hover:underline">{e.name}</Link>
                        </TableCell>
                        <TableCell>{e.industry}</TableCell>
                        <TableCell>{e.state}</TableCell>
                        <TableCell className="text-right">{e.coveredLives}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="carriers" className="m-0 border-none outline-none">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Carrier Name</TableHead>
                    <TableHead>AM Best Rating</TableHead>
                    <TableHead>Phone</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={3}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : results?.carriers.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="h-24 text-center text-slate-500">No carriers found</TableCell></TableRow>
                  ) : (
                    results?.carriers.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>{c.amBestRating}</TableCell>
                        <TableCell>{c.phoneNumber}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
