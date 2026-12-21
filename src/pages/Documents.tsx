import { useState } from 'react';
import { useDocuments } from '@/hooks/useDocuments';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Plus, Search, Trash2, Download, ExternalLink, Filter } from 'lucide-react';
import { DOCUMENT_TYPE_LABELS, DocumentType } from '@/lib/types';
import { format } from 'date-fns';

export default function Documents() {
  const { documents, isLoading: docsLoading, uploadDocument, deleteDocument, getSignedUrl } = useDocuments();
  const { members, isLoading: membersLoading } = useFamilyMembers();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMember, setFilterMember] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const [uploadData, setUploadData] = useState({
    familyMemberId: '',
    documentType: 'other' as DocumentType,
    documentName: '',
    notes: '',
    file: null as File | null,
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadData.file || !uploadData.familyMemberId) return;

    await uploadDocument.mutateAsync({
      file: uploadData.file,
      familyMemberId: uploadData.familyMemberId,
      documentType: uploadData.documentType,
      documentName: uploadData.documentName || uploadData.file.name,
      notes: uploadData.notes,
    });

    setUploadData({ familyMemberId: '', documentType: 'other', documentName: '', notes: '', file: null });
    setIsDialogOpen(false);
  };

  const handleDownload = async (fileUrl: string, fileName: string) => {
    try {
      const url = await getSignedUrl(fileUrl);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Error downloading document:', error);
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.document_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMember = filterMember === 'all' || doc.family_member_id === filterMember;
    const matchesType = filterType === 'all' || doc.document_type === filterType;
    return matchesSearch && matchesMember && matchesType;
  });

  if (docsLoading || membersLoading) {
    return <div className="text-center py-12"><p className="text-muted-foreground text-lg animate-pulse">Loading documents...</p></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Documents</h1>
          <p className="text-muted-foreground text-lg">Store and manage family documents securely</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2 h-14 px-6 text-lg">
              <Plus className="w-5 h-5" /> Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Upload Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-5 pt-4">
              <div className="space-y-2">
                <Label className="text-base">Family Member *</Label>
                <Select value={uploadData.familyMemberId} onValueChange={(v) => setUploadData({ ...uploadData, familyMemberId: v })} required>
                  <SelectTrigger className="h-12 text-lg">
                    <SelectValue placeholder="Select person" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-base">Document Type *</Label>
                <Select value={uploadData.documentType} onValueChange={(v) => setUploadData({ ...uploadData, documentType: v as DocumentType })} required>
                  <SelectTrigger className="h-12 text-lg">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-base">Document Name</Label>
                <Input
                  placeholder="e.g. Aadhaar Card 2024"
                  value={uploadData.documentName}
                  onChange={(e) => setUploadData({ ...uploadData, documentName: e.target.value })}
                  className="h-12 text-lg"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base">File * (PDF, PNG, JPG)</Label>
                <div className="relative">
                  <Input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setUploadData({ ...uploadData, file: e.target.files?.[0] || null })}
                    className="h-14 py-3 text-lg cursor-pointer"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base">Notes (Optional)</Label>
                <Input
                  placeholder="Add any additional info"
                  value={uploadData.notes}
                  onChange={(e) => setUploadData({ ...uploadData, notes: e.target.value })}
                  className="h-12"
                />
              </div>

              <Button type="submit" className="w-full h-14 text-lg" disabled={uploadDocument.isPending}>
                {uploadDocument.isPending ? 'Uploading...' : 'Upload Document'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-10 border-none bg-accent/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filterMember} onValueChange={setFilterMember}>
            <SelectTrigger className="w-[180px] h-10">
              <SelectValue placeholder="All Members" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Members</SelectItem>
              {members.map(m => (
                <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px] h-10">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <Card className="text-center py-20 border-dashed">
          <CardContent>
            <div className="w-24 h-24 bg-accent rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-12 h-12 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">No Documents Found</h3>
            <p className="text-muted-foreground text-lg max-w-sm mx-auto">
              {searchQuery || filterMember !== 'all' || filterType !== 'all'
                ? "We couldn't find any documents matching your filters."
                : "Upload and organize your family's important documents securely in one place."}
            </p>
            {(searchQuery || filterMember !== 'all' || filterType !== 'all') && (
              <Button variant="ghost" className="mt-4" onClick={() => { setSearchQuery(''); setFilterMember('all'); setFilterType('all'); }}>
                Clear Filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocs.map((doc) => {
            const member = members.find(m => m.id === doc.family_member_id);
            return (
              <Card key={doc.id} className="card-interactive overflow-hidden group">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary transition-colors" onClick={() => handleDownload(doc.file_url, doc.document_name)}>
                        <ExternalLink className="w-5 h-5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive transition-colors" onClick={() => deleteDocument.mutate({ id: doc.id, fileUrl: doc.file_url })}>
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-1 truncate group-hover:text-primary transition-colors">{doc.document_name}</h3>
                  <p className="text-sm font-medium text-muted-foreground mb-4">
                    {DOCUMENT_TYPE_LABELS[doc.document_type]} • {member?.full_name || 'Personal'}
                  </p>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-border">
                    <span className="text-xs text-muted-foreground">
                      Added {format(new Date(doc.uploaded_at), 'dd MMM yyyy')}
                    </span>
                    {doc.file_size && (
                      <span className="text-xs font-mono text-muted-foreground">
                        {(doc.file_size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    )}
                  </div>
                  {doc.notes && (
                    <p className="mt-3 text-sm text-muted-foreground italic line-clamp-2">"{doc.notes}"</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
