"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

export default function DashboardPage() {
  const router = useRouter();
  const [student, setStudent] = useState<{
    studentname?: string;
    studentid?: string;
    totalclasses?: number;
    attendedclasses?: number;
    email?: string;
    marks?: number;
    familyincome?: string;
    examfeepaid?: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [captcha, setCaptcha] = useState({ a: 0, b: 0 });
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [eligibilityResult, setEligibilityResult] = useState<{
    status?: string;
    message?: string;
  } | null>(null);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);

  useEffect(() => {
    const checkAuthAndLoadStudent = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          router.replace('/');
          return;
        }

        const userEmail = session.user.email;
        const { data, error } = await supabase
          .from('students')
          .select(
            'studentname, studentid, totalclasses, attendedclasses, email, marks, familyincome, examfeepaid'
          )
          .eq('email', userEmail)
          .single();

        if (error || !data) {
          setStudent({
            studentname: session.user.email ?? 'Student',
            email: session.user.email,
          });
          setIsLoading(false);
          return;
        }

        setStudent(data);
        setIsLoading(false);
      } catch (error) {
        console.error('Auth check failed:', error);
        router.replace('/');
      }
    };

    const generateCaptcha = () => {
      const a = Math.floor(Math.random() * 8) + 1;
      const b = Math.floor(Math.random() * 8) + 1;
      setCaptcha({ a, b });
      setCaptchaAnswer('');
      setCaptchaError(null);
    };

    generateCaptcha();
    checkAuthAndLoadStudent();
  }, [router]);

  const triggerEligibilityCheck = async () => {
    if (!student) return;

    const answer = Number(captchaAnswer);
    if (isNaN(answer) || answer !== captcha.a + captcha.b) {
      setCaptchaError('Please solve the captcha correctly.');
      return;
    }

    setCaptchaError(null);
    setEligibilityError(null);
    setEligibilityResult(null);
    setIsCheckingEligibility(true);

    try {
      const response = await fetch(
        'https://prod-27.southindia.logic.azure.com:443/workflows/a02cd633424246cba76bb1a08913885b/triggers/When_an_HTTP_request_is_received/paths/invoke?api-version=2016-10-01&sp=%2Ftriggers%2FWhen_an_HTTP_request_is_received%2Frun&sv=1.0&sig=XTS7j94C7X6oI0WP2kO4k-Z8xqBaXi79pZvCqS5py3c',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            studentId: student.studentid ?? '',
            studentName: student.studentname ?? '',
            marks: Number(student.marks) || 0,
            familyIncome: Number(student.familyincome) || 0,
            totalClasses: Number(student.totalclasses) || 0,
            attendedClasses: Number(student.attendedclasses) || 0,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setEligibilityError(data?.message ?? 'Eligibility check failed.');
      } else {
        setEligibilityResult({
          status: data?.status ?? 'Completed',
          message: data?.message ?? 'Check complete',
        });
      }
    } catch (error) {
      setEligibilityError('Unable to reach eligibility service.');
    } finally {
      setIsCheckingEligibility(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  if (isLoading) {
    return <div className="login-shell">Loading dashboard…</div>;
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-nav">
        <div>
          <h1>Hi {student?.studentname ?? 'Student'}</h1>
        </div>

        <button className="logout-button" onClick={handleSignOut}>
          Logout
        </button>
      </header>

      <div className="dashboard-grid">
        <div className="info-card">
          <h2>Student Overview</h2>
          <div className="student-details">
            <p>
              <strong>Name:</strong> {student?.studentname ?? 'N/A'}
            </p>
            <p>
              <strong>Student ID:</strong> {student?.studentid ?? 'N/A'}
            </p>
            <p>
              <strong>Email:</strong> {student?.email ?? 'N/A'}
            </p>
            <p>
              <strong>Total classes:</strong> {student?.totalclasses ?? '0'}
            </p>
            <p>
              <strong>Attended classes:</strong> {student?.attendedclasses ?? '0'}
            </p>
            <p>
              <strong>Marks:</strong> {student?.marks ?? '0'}
            </p>
            <p>
              <strong>Family income:</strong> {student?.familyincome ?? 'N/A'}
            </p>
            <p>
              <strong>Exam fee paid:</strong> {student?.examfeepaid ? 'Yes' : 'No'}
            </p>
          </div>
        </div>

        <div className="info-card eligibility-card">
          <h2>Scholarship Eligibility</h2>
          <p className="eligibility-label">Solve to verify:</p>
          <div className="captcha-row">
            <span>{captcha.a} + {captcha.b} =</span>
            <input
              type="number"
              className="captcha-input"
              value={captchaAnswer}
              onChange={(event) => setCaptchaAnswer(event.target.value)}
              placeholder="Answer"
            />
          </div>
          {captchaError ? <div className="error-text">{captchaError}</div> : null}

          <button
            className="eligibility-button"
            onClick={triggerEligibilityCheck}
            disabled={isCheckingEligibility}
          >
            {isCheckingEligibility ? 'Checking...' : 'Check eligibility'}
          </button>

          {eligibilityResult ? (
            <div className="eligibility-response">
              <p>
                <strong>Status:</strong> {eligibilityResult.status}
              </p>
              <p>
                <strong>Message:</strong> {eligibilityResult.message}
              </p>
            </div>
          ) : null}

          {eligibilityError ? (
            <div className="error-text">{eligibilityError}</div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
