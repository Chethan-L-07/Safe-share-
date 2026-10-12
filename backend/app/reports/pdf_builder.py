import io
from datetime import datetime
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

class SafeSharePDFBuilder:
    """Generates the official SafeShare Digital Footprint & Privacy Report PDF."""

    def build_pdf(self, report_data: Dict[str, Any]) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        
        # Custom Corporate / Security Styles
        primary_color = colors.HexColor("#0f172a") # Slate 900
        accent_color = colors.HexColor("#2563eb")  # Blue 600
        text_muted = colors.HexColor("#64748b")    # Slate 500

        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=22,
            leading=26,
            textColor=primary_color,
            spaceAfter=4
        )
        
        subtitle_style = ParagraphStyle(
            'DocSubtitle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=10,
            leading=14,
            textColor=text_muted,
            spaceAfter=12
        )

        h2_style = ParagraphStyle(
            'SectionHeading',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=12,
            leading=16,
            textColor=primary_color,
            spaceBefore=12,
            spaceAfter=6
        )

        body_style = ParagraphStyle(
            'Body',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#1e293b")
        )

        badge_verified = ParagraphStyle(
            'VerifiedBadge',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=11,
            leading=14,
            textColor=colors.HexColor("#047857") # Emerald
        )

        story = []

        # 1. Header & Cover
        scan_id = report_data.get("scan_id", "UNKNOWN")
        scan_time = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
        
        story.append(Paragraph("SAFESHARE", title_style))
        story.append(Paragraph("DIGITAL FOOTPRINT & PRIVACY REPORT", ParagraphStyle('Sub', fontName='Helvetica-Bold', fontSize=12, leading=16, textColor=accent_color)))
        story.append(Paragraph(f"Scan Identifier: <b>{scan_id}</b> &bull; Generated: {scan_time}", subtitle_style))
        story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#cbd5e1"), spaceAfter=14))

        # 2. Executive Privacy Status Summary
        status = report_data.get("final_status", "PRIVACY_VERIFIED")
        status_color = "#047857" if "VERIFIED" in status else "#b45309"
        status_html = f"<b>Final System Status:</b> <font color='{status_color}'>{status}</font>"
        story.append(Paragraph(status_html, ParagraphStyle('StatusBox', fontName='Helvetica', fontSize=11, leading=15)))
        story.append(Spacer(1, 10))

        # 3. Image Metadata Table
        story.append(Paragraph("1. Image Asset Summary", h2_style))
        img_meta = [
            ["Original Filename:", str(report_data.get("filename", "image.png")), "Dimensions:", f"{report_data.get('width', 0)} x {report_data.get('height', 0)} px"],
            ["MIME Type:", str(report_data.get("mime_type", "image/png")), "File Size:", f"{round(report_data.get('file_size', 0)/1024, 1)} KB"]
        ]
        t_meta = Table(img_meta, colWidths=[120, 150, 100, 150])
        t_meta.setStyle(TableStyle([
            ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
            ('FONTSIZE', (0,0), (-1,-1), 8.5),
            ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor("#334155")),
            ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
            ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('TOPPADDING', (0,0), (-1,-1), 3),
        ]))
        story.append(t_meta)
        story.append(Spacer(1, 10))

        # 4. Sensitive Findings Table
        story.append(Paragraph("2. Detected Privacy & Sensitive Findings", h2_style))
        findings = report_data.get("findings", [])
        if findings:
            finding_rows = [["#", "Category", "Risk Level", "Confidence", "Recommended Action", "Explanation"]]
            for idx, f in enumerate(findings, 1):
                risk_txt = f.get('risk_level', 'MEDIUM')
                finding_rows.append([
                    str(idx),
                    f.get('category', '').replace('_', ' ').title(),
                    risk_txt,
                    f"{round(f.get('confidence', 0)*100, 1)}%",
                    f.get('recommended_action', 'BLUR'),
                    Paragraph(f.get('explanation', ''), body_style)
                ])
            t_findings = Table(finding_rows, colWidths=[20, 95, 65, 55, 95, 210])
            t_findings.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 8),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('TOPPADDING', (0,0), (-1,-1), 4),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_findings)
        else:
            story.append(Paragraph("No sensitive personal information was detected in this scan.", body_style))
        
        story.append(Spacer(1, 10))

        # 5. Protection & Verification Results
        story.append(Paragraph("3. Protection & Defensive Attack Verification Loop", h2_style))
        protection_info = report_data.get("protection_info", {})
        attempts = protection_info.get("attempts", [])
        
        prot_summary_rows = [
            ["Consent Decision:", protection_info.get("consent_decision", "PROTECT_ALL"), "Iterations Run:", str(len(attempts) or 1)],
            ["Protection Method:", protection_info.get("method", "ADAPTIVE"), "Final Leakage:", f"{protection_info.get('residual_count', 0)} entities detected"]
        ]
        t_prot = Table(prot_summary_rows, colWidths=[120, 150, 100, 150])
        t_prot.setStyle(TableStyle([
            ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
            ('FONTSIZE', (0,0), (-1,-1), 8.5),
            ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
            ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ]))
        story.append(t_prot)
        story.append(Spacer(1, 8))

        # 6. Public Exposure Findings & Evidence Integrity
        story.append(Paragraph("4. Public Exposure Discovery & Evidence", h2_style))
        exposures = report_data.get("exposures", [])
        if exposures:
            exp_rows = [["Domain", "Source URL", "Match Conf.", "Status", "Evidence Hash (SHA-256)"]]
            for exp in exposures:
                ev = exp.get("evidence") or {}
                ev_hash = ev.get("evidence_hash", "N/A")
                exp_rows.append([
                    exp.get("domain", ""),
                    Paragraph(f"<font size='7'>{exp.get('source_url', '')[:50]}...</font>", body_style),
                    f"{exp.get('similarity_score', 0)}%",
                    exp.get("match_classification", ""),
                    Paragraph(f"<font size='6' face='Courier'>{ev_hash[:24]}...</font>", body_style)
                ])
            t_exp = Table(exp_rows, colWidths=[90, 160, 60, 90, 140])
            t_exp.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 8),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('TOPPADDING', (0,0), (-1,-1), 4),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_exp)
        else:
            story.append(Paragraph("No public exposure occurrences identified across configured search providers.", body_style))

        story.append(Spacer(1, 14))

        # 7. Remediation & Legal Notice
        story.append(Paragraph("5. Remediation & Technical Disclaimers", h2_style))
        disclaimer_text = (
            "SafeShare evidence packages provide technical verification signals including perceptual hashes, "
            "visual embeddings, and text overlap. The evidence hash guarantees data integrity since generation. "
            "SafeShare does not claim exhaustive internet coverage or automated third-party deletion guarantee."
        )
        story.append(Paragraph(disclaimer_text, ParagraphStyle('Disc', parent=body_style, textColor=text_muted, fontSize=7.5, leading=11)))

        doc.build(story)
        return buffer.getvalue()
