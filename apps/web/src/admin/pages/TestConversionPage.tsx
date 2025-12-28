// apps/web/src/admin/pages/TestConversionPage.tsx
import { useState, useEffect } from 'react';
import axios from 'axios';

interface Estimate {
  id: string;
  estimateNumber: string;
  type: string;
  title: string;
  amount: number;
  status: string;
  customer: {
    name: string;
  };
  convertedToJob: {
    jobNumber: string;
  } | null;
}

export default function TestConversionPage() {
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadEstimates();
  }, []);

  const loadEstimates = async () => {
    try {
      const response = await axios.get('/api/crm/estimates');
      // Only show estimates that can be converted
      const convertible = response.data.filter((e: Estimate) => 
        ['sent', 'approved'].includes(e.status) && !e.convertedToJob
      );
      setEstimates(convertible);
      setResult(`✓ Loaded ${convertible.length} convertible estimates`);
    } catch (error: any) {
      setResult(`✗ Error loading estimates: ${error.message}`);
    }
  };

  const testConversion = async (estimateId: string) => {
    setLoading(true);
    setResult('Converting...');

    try {
      const response = await axios.post(`/api/crm/estimates/${estimateId}/convert`);
      setResult(`✓ SUCCESS! Created job: ${response.data.job.jobNumber}`);
      console.log('Conversion response:', response.data);
      
      // Reload estimates after conversion
      setTimeout(loadEstimates, 1000);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || error.message;
      setResult(`✗ FAILED: ${errorMsg}`);
      console.error('Conversion error:', error.response?.data || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '32px', marginBottom: '20px' }}>
        🧪 Test Estimate → Job Conversion
      </h1>

      {/* Result Box */}
      <div style={{
        background: result.includes('✓') ? '#D1FAE5' : result.includes('✗') ? '#FEE2E2' : '#F3F4F6',
        border: `2px solid ${result.includes('✓') ? '#10B981' : result.includes('✗') ? '#EF4444' : '#E5E7EB'}`,
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '24px',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        {result || 'Ready to test conversion...'}
      </div>

      {/* Instructions */}
      <div style={{
        background: '#FEF3C7',
        border: '2px solid #F59E0B',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '24px'
      }}>
        <h3 style={{ margin: '0 0 8px 0', color: '#92400E' }}>How to test:</h3>
        <ol style={{ margin: 0, paddingLeft: '20px', color: '#92400E' }}>
          <li>Make sure you have at least one estimate with status "sent" or "approved"</li>
          <li>Click "Test Convert" button below</li>
          <li>Check the result message</li>
          <li>Go to Jobs page to verify the job was created</li>
        </ol>
      </div>

      {/* Estimates List */}
      <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>
        Convertible Estimates ({estimates.length})
      </h2>

      {estimates.length === 0 ? (
        <div style={{
          background: 'white',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          color: '#9CA3AF'
        }}>
          No convertible estimates found. Create an estimate with "sent" or "approved" status first.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {estimates.map((est) => (
            <div
              key={est.id}
              style={{
                background: 'white',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                  {est.estimateNumber} - {est.title}
                </div>
                <div style={{ fontSize: '14px', color: '#6B7280' }}>
                  Customer: {est.customer.name} • 
                  Type: {est.type} • 
                  Amount: ${Number(est.amount).toLocaleString()} • 
                  Status: {est.status}
                </div>
              </div>
              <button
                onClick={() => testConversion(est.id)}
                disabled={loading}
                style={{
                  background: loading ? '#9CA3AF' : '#10B981',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                {loading ? '⏳ Converting...' : '🔄 Test Convert'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* API Endpoint Info */}
      <div style={{
        background: '#F3F4F6',
        border: '1px solid #E5E7EB',
        borderRadius: '8px',
        padding: '16px',
        marginTop: '24px',
        fontFamily: 'monospace',
        fontSize: '12px'
      }}>
        <div><strong>Endpoint:</strong> POST /api/crm/estimates/:id/convert</div>
        <div><strong>Expected Response:</strong> {`{ job: {...}, message: "..." }`}</div>
      </div>
    </div>
  );
}
