import { jsPDF } from 'jspdf';
import { Professor } from '../types';

export function generateProfessorCV(professor: Professor) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const primaryPink = [228, 0, 127]; // #54258A
  const darkNavy = [36, 19, 53]; // #403047
  const textGray = [80, 80, 90];

  // Top header banner
  doc.setFillColor(254, 238, 246); // light pink
  doc.rect(0, 0, 210, 48, 'F');

  // Accent line
  doc.setFillColor(228, 0, 127);
  doc.rect(0, 0, 8, 48, 'F');

  // Name & Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(primaryPink[0], primaryPink[1], primaryPink[2]);
  doc.text(professor.name, 16, 18);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text(professor.designation, 16, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(textGray[0], textGray[1], textGray[2]);
  doc.text(`${professor.department} | ${professor.institution}, ${professor.location}`, 16, 33);
  
  const isEmailBlurred = professor.emailVisibility === 'blur' || professor.privacySettings?.emailVisibility === 'blur';
  const isPhoneBlurred = professor.phoneVisibility === 'blur' || professor.privacySettings?.phoneVisibility === 'blur';

  const displayEmail = isEmailBlurred
    ? (professor.email ? `${professor.email[0]}•••••@${professor.email.split('@')[1] || 'domain.com'}` : '[Protected]')
    : (professor.email || 'N/A');

  const displayPhone = isPhoneBlurred
    ? (professor.phone ? `${professor.phone.slice(0, 4)} ••••• ••${professor.phone.slice(-3)}` : '[Protected]')
    : (professor.phone || 'N/A');

  doc.text(`Email: ${displayEmail} | Phone: ${displayPhone}`, 16, 40);

  let yPos = 58;

  // Section helper
  const addSectionTitle = (title: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(primaryPink[0], primaryPink[1], primaryPink[2]);
    doc.text(title.toUpperCase(), 16, yPos);

    doc.setDrawColor(228, 0, 127);
    doc.setLineWidth(0.5);
    doc.line(16, yPos + 2, 194, yPos + 2);
    yPos += 8;
  };

  // About Me
  addSectionTitle('Executive Summary');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  const aboutLines = doc.splitTextToSize(professor.about, 178);
  doc.text(aboutLines, 16, yPos);
  yPos += aboutLines.length * 5 + 6;

  // Education
  addSectionTitle('Educational Qualifications');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);

  professor.degreeInfo.forEach((deg) => {
    doc.text(`• ${deg.degree} in ${deg.specialization}`, 16, yPos);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textGray[0], textGray[1], textGray[2]);
    doc.text(`${deg.institution} (${deg.year})`, 130, yPos);
    yPos += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  });
  yPos += 4;

  // Work Experience
  addSectionTitle('Academic & Teaching Experience');
  professor.workingInfo.experiences.forEach((exp) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(`• ${exp.title}`, 16, yPos);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textGray[0], textGray[1], textGray[2]);
    doc.text(`${exp.institution} | ${exp.duration}`, 18, yPos + 4.5);
    yPos += 9.5;
  });
  yPos += 3;

  // Research Papers
  if (professor.researchPapers.length > 0) {
    addSectionTitle('Selected Research Publications');
    professor.researchPapers.slice(0, 4).forEach((paper, idx) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      const titleLines = doc.splitTextToSize(`${idx + 1}. "${paper.title}"`, 175);
      doc.text(titleLines, 16, yPos);
      yPos += titleLines.length * 4.5;

      doc.setFont('helvetica', 'italic');
      doc.setTextColor(textGray[0], textGray[1], textGray[2]);
      doc.text(`Published in: ${paper.journal} (${paper.year})`, 20, yPos);
      yPos += 6;
    });
    yPos += 2;
  }

  // Key Achievements
  if (professor.achievements.length > 0) {
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }
    addSectionTitle('Honors & Awards');
    professor.achievements.forEach((ach) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.text(`• ${ach.title}`, 16, yPos);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textGray[0], textGray[1], textGray[2]);
      doc.text(`${ach.issuer}`, 120, yPos);
      yPos += 5.5;
    });
  }

  // Save the PDF
  const cleanName = professor.name.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`CV_${cleanName}.pdf`);
}
