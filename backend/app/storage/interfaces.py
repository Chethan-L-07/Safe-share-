from abc import ABC, abstractmethod
from typing import BinaryIO, Optional

class StorageService(ABC):
    @abstractmethod
    def save_file(self, file_content: bytes, destination_path: str) -> str:
        """Save bytes to storage and return relative or canonical path."""
        pass

    @abstractmethod
    def get_file_bytes(self, storage_path: str) -> bytes:
        """Retrieve bytes from storage."""
        pass

    @abstractmethod
    def file_exists(self, storage_path: str) -> bool:
        """Check if file exists in storage."""
        pass

    @abstractmethod
    def delete_file(self, storage_path: str) -> bool:
        """Delete file from storage."""
        pass

    @abstractmethod
    def get_url(self, storage_path: str) -> str:
        """Get publicly accessible or API relative URL."""
        pass
