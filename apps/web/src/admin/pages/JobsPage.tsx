// apps/web/src/admin/pages/JobsPage.tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Job {
  id: string;
  jobNumber: string;
  type: string;
  title: string;
  amount: number;
  status: string;
  startDate: string | null;
  completionDate: string | null;
  portalCreated: boolean;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  estimate: {
    id: string;
    estimateNumber: string;
    amount: number;
  } | null;
}

export default function JobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: 'all',
    type: 'all'
  });

  useEffect(() => {
    loadJobs();
  }, [filter]);

  const loadJobs = async () => {
    try {
      const params: any = {};
      if (filter.status !== 'all') params.status = filter.status;
      if (filter.type !== 'all') params.type = filter.type;

      const response = await axios.get('/api/crm/jobs', { params });
      setJobs(response.data);
    } catch (error) {
      console.error('Failed to load jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateJobStatus = async (jobId: string, newStatus: string) => {
    try {
      await axios.put(`/api/crm/jobs/${jobId}`, { status: newStatus });
      loadJobs();
    } catch (error) {
      alert('Failed to update job status');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid #E5E7EB', borderTopColor: '#3B82F6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  const activeJobs = jobs.filter(j => !['completed', 'cancelled'].includes(j.status));
  const convertedJobs = jobs.filter(j => j.estimate !== null);

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid #E5E7EB', padding: '20px 40px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#111827' }}>Jobs</h1>
              <p style={{ margin: '4px 0 0 0', color: '#6B7280', fontSize: '14px' }}>
                {activeJobs.length} active • {convertedJobs.length} converted from estimates
              </p>
            </div>
            <button
              onClick={() => navigate('/admin/crm')}
              style={{
                background: 'white',
                color: '#6B7280',
                border: '1px solid #E5E7EB',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              ← Back to CRM
            </button>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <select
              value={filter.type}
              onChange={(e) => setFilter({ ...filter, type: e.target.value })}
              style={{
                padding: '8px 12px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Types</option>
              <option value="repipe">Repipe</option>
              <option value="service">Service</option>
            </select>

            <select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
              style={{
                padding: '8px 12px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Jobs Table */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px' }}>
        <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Job #</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Customer</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Type</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Amount</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>From Estimate</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '60px', textAlign: 'center', color: '#9CA3AF' }}>
                    No jobs found. Convert an estimate to create your first job!
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr
                    key={job.id}
                    style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer' }}
                    onClick={() => navigate(`/admin/crm/jobs/${job.id}`)}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#F9FAFB'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                  >
                    <td style={{ padding: '16px' }}>
                      <div style={{ fontWeight: '600', color: '#111827' }}>{job.jobNumber}</div>
                      <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '2px' }}>
                        {new Date(job.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ color: '#111827' }}>{job.customer.name}</div>
                      <div style={{ fontSize: '12px', color: '#6B7280' }}>{job.customer.email}</div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 12px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                        background: job.type === 'repipe' ? '#DBEAFE' : '#E0E7FF',
                        color: job.type === 'repipe' ? '#1E40AF' : '#3730A3'
                      }}>
                        {job.type === 'repipe' ? '🔧 Repipe' : '⚙️ Service'}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontWeight: '600', color: '#111827' }}>
                      ${Number(job.amount).toLocaleString()}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <StatusBadge status={job.status} />
                    </td>
                    <td style={{ padding: '16px' }}>
                      {job.estimate ? (
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '600', color: '#6366F1' }}>
                            ✓ {job.estimate.estimateNumber}
                          </div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF' }}>
                            Est: ${Number(job.estimate.amount).toLocaleString()}
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Manual entry</span>
                      )}
                    </td>
                    <td style={{ padding: '16px' }} onClick={(e) => e.stopPropagation()}>
                      <select
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value)}
                        style={{
                          padding: '6px 12px',
                          border: '1px solid #E5E7EB',
                          borderRadius: '6px',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="pending">Pending</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: any = {
    pending: { bg: '#FEF3C7', text: '#92400E' },
    scheduled: { bg: '#DBEAFE', text: '#1E40AF' },
    in_progress: { bg: '#E0E7FF', text: '#3730A3' },
    completed: { bg: '#D1FAE5', text: '#065F46' },
    cancelled: { bg: '#FEE2E2', text: '#991B1B' }
  };

  const color = colors[status] || colors.pending;

  return (
    <span style={{
      fontSize: '11px',
      padding: '4px 8px',
      borderRadius: '6px',
      background: color.bg,
      color: color.text,
      fontWeight: '600',
      textTransform: 'capitalize'
    }}>
      {status.replace('_', ' ')}
    </span>
  );
}
