import PDFCompressor from '@/components/pdf-compressor';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Compresor de PDF
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Reduce el tamaño de tus archivos PDF de forma segura en tu navegador. 
            Tus archivos nunca se suben a ningún servidor.
          </p>
        </div>
        
        <PDFCompressor />
      </div>
    </main>
  );
}
