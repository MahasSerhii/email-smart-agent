import { EML_EXTENSION } from '@constants/app.constants'

export const isEmlFile = (file: Pick<File, 'name'>): boolean =>
  file.name.toLowerCase().endsWith(EML_EXTENSION)
