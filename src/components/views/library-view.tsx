'use client';

import React, { useState } from 'react';
import {
  Check,
  Edit2,
  FileText,
  Loader2,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useMindTraceStore } from '@/stores/use-mindtrace-store';
import { extractPdfPages } from '@/lib/documents/pdf-extractor';
import { localDB } from '@/lib/storage/indexed-db';
import { StudyDocument } from '@/types/mindtrace';

export function LibraryView() {
  const {
    activeProfile,
    documents,
    refreshProfileData,
    notify,
    setSelectedDocumentId,
    setActiveTab,
  } = useMindTraceStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const processFile = async (file: File) => {
    if (!activeProfile) return;
    setExtracting(true);
    try {
      const { pageCount, pages } = await extractPdfPages(file);
      const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      const newDoc: StudyDocument = {
        id: crypto.randomUUID(),
        profileUsername: activeProfile.username,
        title: cleanTitle,
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
        pageCount,
        pages,
        extractedTopics: [],
        status: 'ready',
      };
      await localDB.saveDocument(newDoc);
      await refreshProfileData();
      setSelectedDocumentId(newDoc.id);
      notify('success', `Extracted ${pageCount} pages from "${cleanTitle}".`);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'PDF extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleRenameSave = async (doc: StudyDocument) => {
    if (!renameValue.trim()) return;
    await localDB.saveDocument({ ...doc, title: renameValue.trim() });
    await refreshProfileData();
    setRenamingId(null);
    notify('success', 'Document title updated.');
  };

  const handleDelete = async (docId: string) => {
    if (!activeProfile) return;
    await localDB.deleteDocument(activeProfile.username, docId);
    await refreshProfileData();
    setConfirmDeleteId(null);
    notify('success', 'Document and extracted text deleted locally.');
  };

  const filteredDocs = documents.filter((d) =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e2e2df] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight">My Library</h1>
        <p className="text-xs text-[#575753] mt-1">
          Upload text-based PDFs. All text extraction runs locally in your browser and persists in
          IndexedDB.
        </p>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`border border-dashed rounded-md p-8 text-center transition-colors ${
          dragActive ? 'border-[#1c1c1a] bg-[#f4f4f2]' : 'border-[#c8c8c3] bg-white'
        }`}
      >
        {extracting ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#1c1c1a]"/>
            <p className="text-sm font-medium">Extracting text and page structure...</p>
            <p className="text-xs text-[#575753]">Processing locally via PDF.js</p>
          </div>
        ) : (
          <div className="space-y-3">
            <UploadCloud className="w-6 h-6 mx-auto text-[#575753]"/>
            <div>
              <p className="text-sm font-medium">Drag and drop a PDF file here</p>
              <p className="text-xs text-[#575753] mt-0.5">
                Text-based PDFs up to 20 MB (Scanned/image PDFs without text layer are rejected)
              </p>
            </div>
            <label className="inline-block px-4 py-2 bg-[#1c1c1a] text-white text-xs font-medium rounded cursor-pointer hover:bg-black">
              Select PDF File
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#575753]"/>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search documents by title..."
          className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#e2e2df] rounded focus:outline-none focus:border-[#1c1c1a]"
        />
      </div>

      {/* Document List */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white border border-[#e2e2df] rounded-md p-8 text-center text-xs text-[#575753]">
          {documents.length === 0
            ? 'No documents uploaded yet.'
            : 'No documents match your search query.'}
        </div>
      ) : (
        <div className="divide-y divide-[#e2e2df] border border-[#e2e2df] bg-white rounded-md">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <FileText className="w-4 h-4 text-[#575753] shrink-0 mt-1"/>
                <div className="min-w-0 flex-1">
                  {renamingId === doc.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        className="px-2 py-1 text-sm border border-[#1c1c1a] rounded w-full max-w-sm"
                        autoFocus
                      />
                      <button
                        onClick={() => void handleRenameSave(doc)}
                        className="p-1 bg-[#1c1c1a] text-white rounded"
                        title="Save"
                      >
                        <Check className="w-3.5 h-3.5"/>
                      </button>
                      <button
                        onClick={() => setRenamingId(null)}
                        className="p-1 border border-[#e2e2df] rounded"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5"/>
                      </button>
                    </div>
                  ) : (
                    <div className="text-sm font-medium text-[#141413] truncate">{doc.title}</div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#575753] mt-1">
                    <span>{doc.pageCount} pages</span>
                    <span>•</span>
                    <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="font-mono text-[11px] uppercase text-[#141413]">
                      Extracted ({doc.status})
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    setSelectedDocumentId(doc.id);
                    setActiveTab('explainback');
                  }}
                  className="px-3 py-1.5 text-xs bg-[#1c1c1a] text-white rounded hover:bg-black"
                >
                  ExplainBack
                </button>
                <button
                  onClick={() => {
                    setRenamingId(doc.id);
                    setRenameValue(doc.title);
                  }}
                  className="p-1.5 text-[#575753] hover:text-[#141413] border border-[#e2e2df] rounded"
                  title="Rename document"
                >
                  <Edit2 className="w-3.5 h-3.5"/>
                </button>

                {confirmDeleteId === doc.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => void handleDelete(doc.id)}
                      className="px-2.5 py-1 text-xs bg-neutral-900 text-white rounded"
                    >
                      Confirm Delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 text-xs border border-[#e2e2df] rounded"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(doc.id)}
                    className="p-1.5 text-[#575753] hover:text-[#141413] border border-[#e2e2df] rounded"
                    title="Delete document"
                  >
                    <Trash2 className="w-3.5 h-3.5"/>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}