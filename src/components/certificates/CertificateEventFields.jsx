'use client';

export const CERTIFICATE_TYPES = [
  ['TRAINING_COMPLETION', 'Training Completion'],
  ['INTERNSHIP', 'Internship'],
  ['ASSESSMENT_PARTICIPATION', 'Assessment Participation'],
  ['ACHIEVEMENT', 'Achievement'],
  ['MERIT', 'Merit'],
  ['WORKSHOP', 'Workshop'],
  ['WORKSHOP_PARTICIPATION', 'Workshop Participation'],
  ['SEMINAR_PARTICIPATION', 'Seminar Participation'],
  ['INDUSTRIAL_VISIT', 'Industrial Visit'],
];

export function isTrainingCertificate(type) {
  return type === 'TRAINING_COMPLETION' || type === 'INTERNSHIP';
}

export default function CertificateEventFields({ certificateType, value, onChange }) {
  if (isTrainingCertificate(certificateType)) return null;

  const workshop = ['WORKSHOP', 'WORKSHOP_PARTICIPATION'].includes(certificateType);
  const seminar = certificateType === 'SEMINAR_PARTICIPATION';
  const visit = certificateType === 'INDUSTRIAL_VISIT';
  const graded = ['ACHIEVEMENT', 'MERIT'].includes(certificateType);
  const title = workshop ? ['workshopName', 'Workshop name']
    : seminar ? ['seminarName', 'Seminar name']
    : visit ? ['eventTopic', 'Industrial visit title']
    : ['assessmentName', 'Assessment or achievement name'];
  const fields = [
    [...title, 'text', true],
    ['eventDate', 'Event date', 'date', true],
    ...(workshop || seminar ? [
      ['eventTopic', 'Topic'], [seminar ? 'speakerName' : 'trainerName', seminar ? 'Speaker' : 'Trainer'],
    ] : []),
    ...(workshop || seminar || visit ? [['eventVenue', visit ? 'Organization or site' : 'Venue'], ['eventDuration', 'Event duration']] : []),
    ...(graded ? [['score', 'Score'], ['grade', 'Grade'], ['rank', 'Rank'], ['achievement', 'Achievement']] : []),
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {fields.map(([key, label, type = 'text', required = false]) => (
        <label key={key} className="block text-xs font-semibold text-slate-700">
          {label}{required && ' *'}
          <input required={required} type={type} value={value[key] || ''} onChange={(event) => onChange({ ...value, [key]: event.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
        </label>
      ))}
      {graded && <p className="text-xs text-slate-500 sm:col-span-2">Enter at least one recorded score, grade, rank or achievement.</p>}
    </div>
  );
}
