import React, { useRef, useState } from "react";
import Papa from "papaparse";
import { Button } from "@/components/ui/button";
import { UploadCloud, Download, FileSpreadsheet, AlertCircle, Loader2 } from "lucide-react";

interface CsvUploaderProps {
  templatePath: string;
  templateFileName: string;
  onUpload: (data: any[]) => Promise<void>;
  loading?: boolean;
}

export function CsvUploader({ templatePath, templateFileName, onUpload, loading = false }: CsvUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        if (results.errors.length > 0) {
          setError(`CSV Parsing Error: ${results.errors[0].message}`);
          return;
        }

        try {
          await onUpload(results.data);
          // Clear input on success
          if (fileInputRef.current) fileInputRef.current.value = "";
        } catch (err: any) {
          setError(err.message || "Upload processing failed");
        }
      },
      error: (err) => {
        setError(`Failed to read file: ${err.message}`);
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 p-6 border border-dashed border-white/20 rounded-2xl bg-zinc-950/30">
      <div className="flex flex-col items-center justify-center text-center space-y-4 py-8">
        <div className="p-4 rounded-full bg-indigo-500/10 border border-indigo-500/20">
          <FileSpreadsheet className="w-8 h-8 text-indigo-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Upload CSV File</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Quickly bulk process multiple items. Download the template below to ensure proper formatting.
          </p>
        </div>

        <div className="flex gap-4 mt-6">
          <Button 
            variant="outline" 
            className="rounded-xl border-white/10 hover:bg-white/5"
            onClick={() => window.open(templatePath, "_blank")}
            disabled={loading}
          >
            <Download className="w-4 h-4 mr-2" />
            Download Template
          </Button>

          <Button 
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadCloud className="w-4 h-4 mr-2" />}
            Select File
          </Button>
          <input 
            type="file" 
            accept=".csv" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500">
          <AlertCircle className="shrink-0 h-5 w-5" />
          <p className="text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}
