// ProfileSetupModal is no longer needed — profile is collected at registration.
// This file is kept as a no-op to avoid import errors during migration.

interface ProfileSetupModalProps {
  onComplete: () => void;
}

export function ProfileSetupModal({
  onComplete: _onComplete,
}: ProfileSetupModalProps) {
  return null;
}
