import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Image, Download, Eye } from "lucide-react";

interface DocumentViewerProps {
  documents: string[];
  title?: string;
}

export function DocumentViewer({ documents, title = "Documents" }: DocumentViewerProps) {
  const [selectedDocument, setSelectedDocument] = useState<string | null>(null);

  if (!documents || documents.length === 0) {
    return (
      <span className="text-muted-foreground text-sm">No documents</span>
    );
  }

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png'].includes(extension || '')) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const getFileType = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    return extension?.toUpperCase() || 'FILE';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-blue-600" />
        <span className="text-sm font-medium">{documents.length} document(s)</span>
      </div>
      
      <div className="space-y-1">
        {documents.map((doc, index) => (
          <div key={index} className="flex items-center justify-between p-2 border rounded-lg">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {getFileIcon(doc)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{doc}</p>
                <Badge variant="outline" className="text-xs">
                  {getFileType(doc)}
                </Badge>
              </div>
            </div>
            
            <div className="flex gap-1">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Eye className="h-3 w-3" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle>{doc}</DialogTitle>
                  </DialogHeader>
                  <div className="flex items-center justify-center min-h-[400px] bg-muted rounded-lg">
                    {['jpg', 'jpeg', 'png'].includes(doc.split('.').pop()?.toLowerCase() || '') ? (
                      <img 
                        src={`/api/documents/${doc}`} 
                        alt={doc}
                        className="max-w-full max-h-full object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : (
                      <iframe
                        src={`/api/documents/${doc}`}
                        className="w-full h-full border-0"
                        title={doc}
                      />
                    )}
                    <div className="text-center space-y-4 hidden">
                      {getFileIcon(doc)}
                      <div>
                        <p className="font-medium">{doc}</p>
                        <p className="text-sm text-muted-foreground">
                          Document could not be displayed
                        </p>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              <Button variant="outline" size="sm">
                <Download className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}