import { useParams } from "wouter";
import { 
  useGetCase, 
  useGetCaseClaims, 
  useListTasks, 
  useListNotes,
  useListDocuments,
  useListReimbursements
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge, PriorityBadge, AccumulationBar } from "@/components/ui/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const caseId = parseInt(id || "0", 10);

  const { data: caseDetail, isLoading: isLoadingCase } = useGetCase(caseId, { query: { enabled: !!caseId } });
  const { data: claimsResponse, isLoading: isLoadingClaims } = useGetCaseClaims(caseId, { query: { enabled: !!caseId } });
  const { data: tasks, isLoading: isLoadingTasks } = useListTasks({ caseId }, { query: { enabled: !!caseId } });
  const { data: notes, isLoading: isLoadingNotes } = useListNotes({ caseId }, { query: { enabled: !!caseId } });
  const { data: documents, isLoading: isLoadingDocs } = useListDocuments({ caseId }, { query: { enabled: !!caseId } });
  const { data: reimbursements, isLoading: isLoadingReimb } = useListReimbursements({ caseId }, { query: { enabled: !!caseId } });

  if (isLoadingCase) {
    return <div className="p-6"><Skeleton className="h-[200px] w-full" /></div>;
  }

  if (!caseDetail) {
    return <div className="p-6 text-center text-slate-500">Case not found</div>;
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{caseDetail.memberName}</h1>
            <StatusBadge status={caseDetail.status} />
            <PriorityBadge priority={caseDetail.priority} />
          </div>
          <div className="text-slate-500 flex items-center gap-4 text-sm font-medium">
            <span>Case #{caseDetail.caseNumber}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
            <span>{caseDetail.employerName}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
            <span>{caseDetail.conditionType}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="col-span-1 lg:col-span-3 border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <div className="mb-4 flex justify-between items-end">
              <div>
                <div className="text-sm font-medium text-slate-500 mb-1">Accumulation to Specific Deductible</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">{formatCurrency(caseDetail.currentAccumulation)}</span>
                  <span className="text-sm text-slate-500">/ {formatCurrency(caseDetail.specificDeductible)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-slate-500 mb-1">Estimated Max Exposure</div>
                <div className="text-xl font-bold text-slate-900">{formatCurrency(caseDetail.estimatedMaxExposure)}</div>
              </div>
            </div>
            <AccumulationBar percent={caseDetail.percentToDeductible} />
          </CardContent>
        </Card>
        <Card className="col-span-1 border-slate-200 shadow-sm bg-slate-50">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-slate-500 mb-4">Key Dates & Action</div>
            <div className="space-y-4">
              <div>
                <div className="text-xs text-slate-500">Next Action</div>
                <div className="font-medium text-sm text-slate-900 mt-0.5">{caseDetail.nextAction || "-"}</div>
                {caseDetail.nextActionDate && (
                  <div className="text-xs text-amber-600 font-medium mt-0.5">Due: {formatDate(caseDetail.nextActionDate)}</div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-500">Filing Deadline</div>
                <div className="font-medium text-sm text-slate-900 mt-0.5">{formatDate(caseDetail.filingDeadline)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Opened Date</div>
                <div className="font-medium text-sm text-slate-900 mt-0.5">{formatDate(caseDetail.openedDate)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="claims" className="w-full">
        <TabsList className="bg-slate-100/50 mb-6 flex overflow-x-auto w-full justify-start rounded-md border border-slate-200 h-auto p-1">
          <TabsTrigger value="claims" className="data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">Claims</TabsTrigger>
          <TabsTrigger value="documents" className="data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">Documents</TabsTrigger>
          <TabsTrigger value="tasks" className="data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">Tasks</TabsTrigger>
          <TabsTrigger value="notes" className="data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">Notes</TabsTrigger>
          <TabsTrigger value="reimbursements" className="data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">Reimbursements</TabsTrigger>
        </TabsList>

        <TabsContent value="claims" className="m-0 border-none outline-none">
          <div className="space-y-6">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="p-4 border-b border-slate-100 bg-white">
                <CardTitle className="text-base">Medical Claims</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Claim #</TableHead>
                    <TableHead>Service / Paid</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Diagnosis / CPT</TableHead>
                    <TableHead className="text-right">Paid Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingClaims ? (
                    <TableRow><TableCell colSpan={6}><Skeleton className="h-16 w-full" /></TableCell></TableRow>
                  ) : claimsResponse?.medical?.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No medical claims</TableCell></TableRow>
                  ) : (
                    claimsResponse?.medical.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono text-xs">{c.claimNumber}</TableCell>
                        <TableCell className="text-sm">
                          {formatDate(c.serviceDate)}<br/>
                          <span className="text-xs text-slate-500">{formatDate(c.paidDate)}</span>
                        </TableCell>
                        <TableCell className="text-sm">{c.providerName}</TableCell>
                        <TableCell className="text-xs">Dx: {c.diagnosisCode}<br/>CPT: {c.cptCode}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(c.paidAmount)}</TableCell>
                        <TableCell><StatusBadge status={c.status} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="p-4 border-b border-slate-100 bg-white">
                <CardTitle className="text-base">Pharmacy Claims</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Claim #</TableHead>
                    <TableHead>Fill / Paid</TableHead>
                    <TableHead>Drug</TableHead>
                    <TableHead>Pharmacy</TableHead>
                    <TableHead className="text-right">Paid Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingClaims ? (
                    <TableRow><TableCell colSpan={6}><Skeleton className="h-16 w-full" /></TableCell></TableRow>
                  ) : claimsResponse?.pharmacy?.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No pharmacy claims</TableCell></TableRow>
                  ) : (
                    claimsResponse?.pharmacy.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono text-xs">{c.claimNumber}</TableCell>
                        <TableCell className="text-sm">
                          {formatDate(c.serviceDate)}<br/>
                          <span className="text-xs text-slate-500">{formatDate(c.paidDate)}</span>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{c.drugName}</div>
                          <div className="text-xs text-slate-500 font-mono">{c.ndcCode}</div>
                        </TableCell>
                        <TableCell className="text-sm">{c.pharmacyName}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(c.paidAmount)}</TableCell>
                        <TableCell><StatusBadge status={c.status} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="m-0 border-none outline-none">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-row justify-between items-center">
              <CardTitle className="text-base">Case Documents</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" /> Upload</Button>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Document Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingDocs ? (
                  <TableRow><TableCell colSpan={5}><Skeleton className="h-16 w-full" /></TableCell></TableRow>
                ) : documents?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">No documents</TableCell></TableRow>
                ) : (
                  documents?.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium text-slate-900">{d.name}</TableCell>
                      <TableCell className="text-sm">{d.documentType}</TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {formatDate(d.uploadedAt)}<br/>
                        <span className="text-xs">by {d.uploadedBy}</span>
                      </TableCell>
                      <TableCell className="text-sm text-slate-500">{d.fileSize}</TableCell>
                      <TableCell><StatusBadge status={d.status} /></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="tasks" className="m-0 border-none outline-none">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-row justify-between items-center">
              <CardTitle className="text-base">Tasks</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" /> New Task</Button>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingTasks ? (
                  <TableRow><TableCell colSpan={5}><Skeleton className="h-16 w-full" /></TableCell></TableRow>
                ) : tasks?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-500">No tasks</TableCell></TableRow>
                ) : (
                  tasks?.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium text-slate-900">{t.title}</TableCell>
                      <TableCell><PriorityBadge priority={t.priority} /></TableCell>
                      <TableCell className="text-sm">{formatDate(t.dueDate)}</TableCell>
                      <TableCell className="text-sm text-slate-600">{t.assignedTo}</TableCell>
                      <TableCell><StatusBadge status={t.status} /></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="m-0 border-none outline-none">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-row justify-between items-center">
              <CardTitle className="text-base">Notes</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" /> Add Note</Button>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingNotes ? (
                <div className="p-4"><Skeleton className="h-32 w-full" /></div>
              ) : notes?.length === 0 ? (
                <div className="text-center py-10 text-slate-500">No notes found.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notes?.map((n) => (
                    <div key={n.id} className="p-4 hover:bg-slate-50/50">
                      <div className="flex justify-between items-center mb-2">
                        <div className="font-medium text-sm text-slate-900">{n.author}</div>
                        <div className="text-xs text-slate-500">{formatDate(n.createdAt)}</div>
                      </div>
                      <div className="text-sm text-slate-700 whitespace-pre-wrap">{n.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reimbursements" className="m-0 border-none outline-none">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="p-4 border-b border-slate-100 bg-white flex flex-row justify-between items-center">
              <CardTitle className="text-base">Reimbursements</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" /> File Claim</Button>
            </CardHeader>
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Date Submitted</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Submitted</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingReimb ? (
                  <TableRow><TableCell colSpan={6}><Skeleton className="h-16 w-full" /></TableCell></TableRow>
                ) : reimbursements?.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-500">No reimbursements</TableCell></TableRow>
                ) : (
                  reimbursements?.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-sm">{formatDate(r.submittedDate)}</TableCell>
                      <TableCell className="text-right text-slate-600">{formatCurrency(r.expectedAmount)}</TableCell>
                      <TableCell className="text-right text-blue-600">{formatCurrency(r.submittedAmount)}</TableCell>
                      <TableCell className="text-right text-emerald-600">{formatCurrency(r.receivedAmount)}</TableCell>
                      <TableCell className="text-right font-medium text-red-600">{formatCurrency(r.outstandingAmount)}</TableCell>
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
