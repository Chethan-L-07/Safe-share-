from app.storage.interfaces import StorageService
from app.config import settings

class S3StorageService(StorageService):
    """Production S3 Storage Adapter using boto3."""
    def __init__(self):
        self.bucket = settings.S3_BUCKET_NAME
        self.region = settings.AWS_REGION
        # Note: boto3 can be initialized lazily when credentials are provided
        self._s3_client = None

    def _get_client(self):
        if self._s3_client is None:
            import boto3
            self._s3_client = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=self.region
            )
        return self._s3_client

    def save_file(self, file_content: bytes, destination_path: str) -> str:
        client = self._get_client()
        client.put_object(
            Bucket=self.bucket,
            Key=destination_path,
            Body=file_content
        )
        return destination_path

    def get_file_bytes(self, storage_path: str) -> bytes:
        client = self._get_client()
        response = client.get_object(Bucket=self.bucket, Key=storage_path)
        return response["Body"].read()

    def file_exists(self, storage_path: str) -> bool:
        client = self._get_client()
        try:
            client.head_object(Bucket=self.bucket, Key=storage_path)
            return True
        except Exception:
            return False

    def delete_file(self, storage_path: str) -> bool:
        client = self._get_client()
        try:
            client.delete_object(Bucket=self.bucket, Key=storage_path)
            return True
        except Exception:
            return False

    def get_url(self, storage_path: str) -> str:
        return f"https://{self.bucket}.s3.{self.region}.amazonaws.com/{storage_path}"
