import { Injectable } from '@nestjs/common';
import { Language } from '../enums/language.enum';
import { MESSAGES, MessageKey } from './messages';

@Injectable()
export class I18nService {
  resolveLanguage(lang?: string): Language {
    if (!lang) return Language.EN;
    const normalized = lang.toLowerCase();
    if (normalized.startsWith('ru')) return Language.RU;
    if (normalized.startsWith('uk') || normalized.startsWith('ua')) {
      return Language.UK;
    }
    return Language.EN;
  }

  t(key: MessageKey, lang?: string): string {
    const language = this.resolveLanguage(lang);
    return MESSAGES[language][key] ?? MESSAGES.en[key];
  }
}
