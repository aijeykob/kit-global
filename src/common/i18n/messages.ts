import { Language } from '../enums/language.enum';

export type MessageKey =
  | 'COMMON_BAD_REQUEST'
  | 'COMMON_INTERNAL_ERROR'
  | 'COMMON_UNAUTHORIZED'
  | 'COMMON_FORBIDDEN'
  | 'VALIDATION_INVALID_OBJECT_ID'
  | 'VALIDATION_GEO_FILTER_INCOMPLETE'
  | 'VALIDATION_DATE_RANGE_INVALID'
  | 'AUTH_LOGIN_FAILED'
  | 'AUTH_TOKEN_INVALID'
  | 'AUTH_REFRESH_INVALID'
  | 'AUTH_USER_NOT_FOUND'
  | 'AUTH_USER_DELETED'
  | 'AUTH_USER_RESTORED'
  | 'AUTH_EMAIL_ALREADY_VERIFIED'
  | 'AUTH_VERIFY_TOKEN_INVALID'
  | 'AUTH_RESET_TOKEN_INVALID'
  | 'AUTH_EMAIL_SENT_IF_EXISTS'
  | 'AUTH_LOGOUT_SUCCESS'
  | 'AUTH_EMAIL_VERIFIED'
  | 'AUTH_PASSWORD_RESET_SUCCESS'
  | 'PROJECT_NOT_FOUND'
  | 'PROJECT_DELETED'
  | 'PROJECT_RESTORED'
  | 'TASK_NOT_FOUND'
  | 'TASK_DELETED'
  | 'TASK_RESTORED'
  | 'TASK_RESTORE_PARENT_DELETED'
  | 'COMMENT_NOT_FOUND'
  | 'COMMENT_DELETED'
  | 'COMMENT_RESTORED';

export const MESSAGES: Record<Language, Record<MessageKey, string>> = {
  en: {
    COMMON_BAD_REQUEST: 'Bad request',
    COMMON_INTERNAL_ERROR: 'Internal server error',
    COMMON_UNAUTHORIZED: 'Unauthorized',
    COMMON_FORBIDDEN: 'Forbidden',
    VALIDATION_INVALID_OBJECT_ID: 'Invalid ObjectId format',
    VALIDATION_GEO_FILTER_INCOMPLETE:
      'lng, lat and radius must be provided together',
    VALIDATION_DATE_RANGE_INVALID: '"from" must be less than or equal to "to"',
    AUTH_LOGIN_FAILED: 'Invalid credentials or access denied',
    AUTH_TOKEN_INVALID: 'Token is invalid or expired',
    AUTH_REFRESH_INVALID: 'Refresh token is invalid or expired',
    AUTH_USER_NOT_FOUND: 'User not found',
    AUTH_USER_DELETED: 'User is deleted',
    AUTH_USER_RESTORED: 'User restored',
    AUTH_EMAIL_ALREADY_VERIFIED: 'Email already verified',
    AUTH_VERIFY_TOKEN_INVALID: 'Verification token is invalid or expired',
    AUTH_RESET_TOKEN_INVALID: 'Reset token is invalid or expired',
    AUTH_EMAIL_SENT_IF_EXISTS:
      'If an account exists, an email with further instructions has been sent',
    AUTH_LOGOUT_SUCCESS: 'Logout successful',
    AUTH_EMAIL_VERIFIED: 'Email successfully verified',
    AUTH_PASSWORD_RESET_SUCCESS: 'Password successfully reset',
    PROJECT_NOT_FOUND: 'Project not found',
    PROJECT_DELETED: 'Project deleted',
    PROJECT_RESTORED: 'Project restored',
    TASK_NOT_FOUND: 'Task not found',
    TASK_DELETED: 'Task deleted',
    TASK_RESTORED: 'Task restored',
    TASK_RESTORE_PARENT_DELETED:
      'Cannot restore subtask while parent task is deleted',
    COMMENT_NOT_FOUND: 'Comment not found',
    COMMENT_DELETED: 'Comment deleted',
    COMMENT_RESTORED: 'Comment restored',
  },
  ru: {
    COMMON_BAD_REQUEST: 'Некорректный запрос',
    COMMON_INTERNAL_ERROR: 'Внутренняя ошибка сервера',
    COMMON_UNAUTHORIZED: 'Не авторизован',
    COMMON_FORBIDDEN: 'Доступ запрещен',
    VALIDATION_INVALID_OBJECT_ID: 'Неверный формат ObjectId',
    VALIDATION_GEO_FILTER_INCOMPLETE:
      'Поля lng, lat и radius должны передаваться вместе',
    VALIDATION_DATE_RANGE_INVALID:
      'Параметр from должен быть меньше или равен to',
    AUTH_LOGIN_FAILED: 'Неверные учетные данные или доступ запрещен',
    AUTH_TOKEN_INVALID: 'Токен недействителен или истек',
    AUTH_REFRESH_INVALID: 'Refresh-токен недействителен или истек',
    AUTH_USER_NOT_FOUND: 'Пользователь не найден',
    AUTH_USER_DELETED: 'Пользователь удален',
    AUTH_USER_RESTORED: 'Пользователь восстановлен',
    AUTH_EMAIL_ALREADY_VERIFIED: 'Email уже подтвержден',
    AUTH_VERIFY_TOKEN_INVALID: 'Токен подтверждения недействителен или истек',
    AUTH_RESET_TOKEN_INVALID: 'Токен сброса недействителен или истек',
    AUTH_EMAIL_SENT_IF_EXISTS:
      'Если аккаунт существует, письмо с инструкциями отправлено',
    AUTH_LOGOUT_SUCCESS: 'Выход выполнен успешно',
    AUTH_EMAIL_VERIFIED: 'Email успешно подтвержден',
    AUTH_PASSWORD_RESET_SUCCESS: 'Пароль успешно изменен',
    PROJECT_NOT_FOUND: 'Проект не найден',
    PROJECT_DELETED: 'Проект удален',
    PROJECT_RESTORED: 'Проект восстановлен',
    TASK_NOT_FOUND: 'Задача не найдена',
    TASK_DELETED: 'Задача удалена',
    TASK_RESTORED: 'Задача восстановлена',
    TASK_RESTORE_PARENT_DELETED:
      'Нельзя восстановить подзадачу, пока родительская задача удалена',
    COMMENT_NOT_FOUND: 'Комментарий не найден',
    COMMENT_DELETED: 'Комментарий удален',
    COMMENT_RESTORED: 'Комментарий восстановлен',
  },
  uk: {
    COMMON_BAD_REQUEST: 'Некоректний запит',
    COMMON_INTERNAL_ERROR: 'Внутрішня помилка сервера',
    COMMON_UNAUTHORIZED: 'Не авторизовано',
    COMMON_FORBIDDEN: 'Доступ заборонено',
    VALIDATION_INVALID_OBJECT_ID: 'Невірний формат ObjectId',
    VALIDATION_GEO_FILTER_INCOMPLETE:
      'Поля lng, lat і radius мають передаватися разом',
    VALIDATION_DATE_RANGE_INVALID:
      'Параметр from має бути меншим або дорівнювати to',
    AUTH_LOGIN_FAILED: 'Невірні облікові дані або доступ заборонено',
    AUTH_TOKEN_INVALID: 'Токен недійсний або протермінований',
    AUTH_REFRESH_INVALID: 'Refresh-токен недійсний або протермінований',
    AUTH_USER_NOT_FOUND: 'Користувача не знайдено',
    AUTH_USER_DELETED: 'Користувача видалено',
    AUTH_USER_RESTORED: 'Користувача відновлено',
    AUTH_EMAIL_ALREADY_VERIFIED: 'Email вже підтверджено',
    AUTH_VERIFY_TOKEN_INVALID:
      'Токен підтвердження недійсний або протермінований',
    AUTH_RESET_TOKEN_INVALID: 'Токен скидання недійсний або протермінований',
    AUTH_EMAIL_SENT_IF_EXISTS:
      'Якщо акаунт існує, лист з подальшими кроками відправлено',
    AUTH_LOGOUT_SUCCESS: 'Вихід виконано успішно',
    AUTH_EMAIL_VERIFIED: 'Email успішно підтверджено',
    AUTH_PASSWORD_RESET_SUCCESS: 'Пароль успішно змінено',
    PROJECT_NOT_FOUND: 'Проєкт не знайдено',
    PROJECT_DELETED: 'Проєкт видалено',
    PROJECT_RESTORED: 'Проєкт відновлено',
    TASK_NOT_FOUND: 'Завдання не знайдено',
    TASK_DELETED: 'Завдання видалено',
    TASK_RESTORED: 'Завдання відновлено',
    TASK_RESTORE_PARENT_DELETED:
      'Неможливо відновити підзавдання, поки батьківське завдання видалене',
    COMMENT_NOT_FOUND: 'Коментар не знайдено',
    COMMENT_DELETED: 'Коментар видалено',
    COMMENT_RESTORED: 'Коментар відновлено',
  },
};
