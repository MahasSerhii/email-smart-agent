from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, Request

from email_agent.constants.limits import SESSION_HEADER
from email_agent.container import Container
from email_agent.exceptions import FieldError, ValidationFailedError


def get_container(request: Request) -> Container:
    container: Container = request.app.state.container
    return container


def get_owner_id(
    session_id: Annotated[str | None, Header(alias=SESSION_HEADER)] = None,
) -> UUID:
    try:
        return UUID(session_id or "")
    except ValueError as error:
        raise ValidationFailedError([FieldError(SESSION_HEADER, "validation.required")]) from error


ContainerDep = Annotated[Container, Depends(get_container)]
OwnerDep = Annotated[UUID, Depends(get_owner_id)]
