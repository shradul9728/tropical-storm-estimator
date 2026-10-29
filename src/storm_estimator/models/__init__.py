"""Model architectures for storm intensity estimation."""

from .baseline import ResNet18Regressor
from .sequence import CNNGRURegressor

__all__ = ["ResNet18Regressor", "CNNGRURegressor"]

