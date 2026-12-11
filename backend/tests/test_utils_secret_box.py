from cryptography.fernet import Fernet

from email_agent.utils.secret_box import SecretBox, is_valid_key


def test_round_trip_and_ciphertext_hides_the_value() -> None:
    box = SecretBox(Fernet.generate_key().decode())
    token = box.encrypt("app-password-123")
    assert "app-password" not in token
    assert box.decrypt(token) == "app-password-123"


def test_other_key_cannot_decrypt() -> None:
    token = SecretBox(Fernet.generate_key().decode()).encrypt("secret")
    assert SecretBox(Fernet.generate_key().decode()).decrypt(token) is None


def test_key_validation() -> None:
    assert is_valid_key(Fernet.generate_key().decode())
    assert not is_valid_key("")
    assert not is_valid_key("not-a-key")
