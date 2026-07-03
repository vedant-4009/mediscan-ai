import React, { useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import toast from 'react-hot-toast';

function ResultCard({ result }) {
  const reportRef = useRef(null);

  if (!result) {
    return (
      <div className="glass-card">
        <h2 className="card-title">Diagnosis Result</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
          Upload an X-ray to see the diagnosis result here.
        </p>
      </div>
    );
  }

  const isPneumonia = result.diagnosis === 'PNEUMONIA';

  const downloadPDF = async () => {
    try {
      toast.loading('Generating PDF...', { id: 'pdf' });

      const canvas = await html2canvas(reportRef.current, {
        backgroundColor: '#1e1b4b',
        scale: 2,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.setFontSize(18);
      pdf.setTextColor(40, 40, 40);
      pdf.text('MediScan AI - Diagnosis Report', 14, 15);

      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);

      pdf.addImage(imgData, 'PNG', 0, 28, pdfWidth, pdfHeight);

      pdf.setFontSize(8);
      pdf.setTextColor(150, 150, 150);
      pdf.text(
        'This report is AI-generated for educational purposes only. Always consult a certified radiologist.',
        14,
        pdf.internal.pageSize.getHeight() - 10
      );

      pdf.save(`MediScan_Report_${Date.now()}.pdf`);
      toast.success('Report downloaded!', { id: 'pdf' });
    } catch (err) {
      toast.error('Failed to generate PDF', { id: 'pdf' });
    }
  };

  return (
    <div className="glass-card">
      <div ref={reportRef} style={{ padding: '0.5rem' }}>
        <h2 className="card-title">Diagnosis Result</h2>

        <div
          style={{
            display: 'inline-block',
            padding: '0.4rem 1rem',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '1rem',
            marginBottom: '1rem',
            background: isPneumonia
              ? 'rgba(248,113,113,0.2)'
              : 'rgba(74,222,128,0.2)',
            color: isPneumonia ? '#f87171' : '#4ade80',
          }}
        >
          {isPneumonia ? '⚠️ Pneumonia Detected' : '✅ Normal'}
        </div>

        <div style={{ marginBottom: '0.8rem' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
            Confidence Score
          </span>
          <div
            style={{
              background: 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              height: '10px',
              marginTop: '0.3rem',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${result.confidence}%`,
                height: '100%',
                background: isPneumonia
                  ? 'linear-gradient(90deg, #f87171, #fca5a5)'
                  : 'linear-gradient(90deg, #4ade80, #86efac)',
              }}
            />
          </div>
          <span style={{ color: 'white', fontSize: '0.9rem', fontWeight: '600' }}>
            {result.confidence}%
          </span>
        </div>

        {result.recommendation && (
          <div>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
              Recommendation
            </span>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', marginTop: '0.3rem' }}>
              {result.recommendation}
            </p>
          </div>
        )}
      </div>

      <button
        onClick={downloadPDF}
        style={{
          width: '100%',
          padding: '0.8rem',
          borderRadius: '10px',
          border: 'none',
          background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
          color: 'white',
          fontWeight: '700',
          fontSize: '0.9rem',
          cursor: 'pointer',
          marginTop: '1rem',
        }}
      >
        📄 Download PDF Report
      </button>
    </div>
  );
}

export default ResultCard;