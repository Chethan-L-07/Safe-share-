from typing import Dict, Any
from app.reports.pdf_builder import SafeSharePDFBuilder
from app.storage import get_storage_service

class ReportService:
    def __init__(self):
        self.pdf_builder = SafeSharePDFBuilder()
        self.storage = get_storage_service()

    def generate_and_save_report(self, report_data: Dict[str, Any]) -> str:
        scan_id = report_data["scan_id"]
        pdf_bytes = self.pdf_builder.build_pdf(report_data)
        
        pdf_filename = f"reports/SafeShare_Report_{scan_id}.pdf"
        self.storage.save_file(pdf_bytes, pdf_filename)
        return pdf_filename
