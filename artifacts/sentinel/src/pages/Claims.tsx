import { useState } from "react";
import { Link } from "wouter";
import { useListMedicalClaims, useListPharmacyClaims } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Claims() {
  const [search, setSearch] = useState("");

  const { data: medicalClaims, isLoading: isLoadingMed } = useListMedicalClaims({
    search: search || undefined,
  });

  const { data: pharmacyClaims, isLoading: isLoadingRx } = useListPharmacyClaims({
    search: search || undefined,
  });

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Claims</h1>
        <p className="text-slate-500 mt-1">Review medical and pharmacy claims for stop-loss candidates</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <Tabs defaultValue="medical" className="w-full">
          <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center space-y-0">
            <TabsList className="bg-slate-100/50">
              <TabsTrigger value="medical" className="data-[state=active]:bg-white">Medical Claims</TabsTrigger>
              <TabsTrigger value="pharmacy" className="data-[state=active]:bg-white">Pharmacy Claims</TabsTrigger>
            </TabsList>
            <div className="flex w-full sm:max-w-sm relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search by claim #, member, or provider..." 
                className="pl-9 bg-slate-50 border-slate-200 w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <TabsContent value="medical" className="m-0 border-none outline-none">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="w-[120px]">Claim #</TableHead>
                      <TableHead>Member</TableHead>
                      <TableHead>Service / Paid Date</TableHead>
                      <TableHead>Provider</TableHead>
                      <TableHead>Codes</TableHead>
                      <TableHead className="text-right">Allowed / Paid</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingMed ? (
                      Array(5).fill(0).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                          <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                        </TableRow>
                      ))
                    ) : medicalClaims?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                          No medical claims found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      medicalClaims?.map((claim) => (
                        <TableRow key={claim.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-mono text-xs text-slate-500">{claim.claimNumber}</TableCell>
                          <TableCell className="font-medium text-slate-900">{claim.memberName}</TableCell>
                          <TableCell>
                            <div className="text-sm">{formatDate(claim.serviceDate)}</div>
                            <div className="text-xs text-slate-500">Paid: {formatDate(claim.paidDate)}</div>
                          </TableCell>
                          <TableCell className="text-sm">{claim.providerName}</TableCell>
                          <TableCell>
                            <div className="text-xs space-y-0.5">
                              <div><span className="text-slate-500">Dx:</span> {claim.diagnosisCode}</div>
                              <div><span className="text-slate-500">CPT:</span> {claim.cptCode}</div>
                              {claim.drgCode && <div><span className="text-slate-500">DRG:</span> {claim.drgCode}</div>}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="font-medium">{formatCurrency(claim.paidAmount)}</div>
                            <div className="text-xs text-slate-500">of {formatCurrency(claim.allowedAmount)}</div>
                          </TableCell>
                          <TableCell><StatusBadge status={claim.status} /></TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="pharmacy" className="m-0 border-none outline-none">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="w-[120px]">Claim #</TableHead>
                      <TableHead>Member</TableHead>
                      <TableHead>Fill / Paid Date</TableHead>
                      <TableHead>Drug (NDC)</TableHead>
                      <TableHead>Pharmacy / Rx</TableHead>
                      <TableHead className="text-right">Allowed / Paid</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingRx ? (
                      Array(5).fill(0).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                          <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                        </TableRow>
                      ))
                    ) : pharmacyClaims?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                          No pharmacy claims found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      pharmacyClaims?.map((claim) => (
                        <TableRow key={claim.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-mono text-xs text-slate-500">{claim.claimNumber}</TableCell>
                          <TableCell className="font-medium text-slate-900">{claim.memberName}</TableCell>
                          <TableCell>
                            <div className="text-sm">{formatDate(claim.serviceDate)}</div>
                            <div className="text-xs text-slate-500">Paid: {formatDate(claim.paidDate)}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-sm text-slate-900">{claim.drugName}</div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">{claim.ndcCode}</div>
                            <div className="text-xs text-slate-500 mt-0.5">Qty: {claim.quantity} ({claim.daysSupply}d)</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{claim.pharmacyName}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{claim.prescriberName}</div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="font-medium">{formatCurrency(claim.paidAmount)}</div>
                            <div className="text-xs text-slate-500">of {formatCurrency(claim.allowedAmount)}</div>
                          </TableCell>
                          <TableCell><StatusBadge status={claim.status} /></TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
