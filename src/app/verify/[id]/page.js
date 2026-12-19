import { redirect } from 'next/navigation';
import { certificateVerificationLink } from '../../../lib/certificatePresentation';

export default function CertificateVerificationRedirect({ params }) {
  redirect(certificateVerificationLink(params.id));
}
