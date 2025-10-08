/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
export type AnalysisModeType = 'lite' | 'pro';

export interface SuggestedOptions {
  includeMetrics?: boolean | undefined;
  includeSuggestions?: boolean | undefined;
  maxSuggestions?: number | undefined;
}

export interface TextAnalysisRequestProps {
  text: string;
  mode: AnalysisModeType;
  options?: SuggestedOptions | undefined;
}

export class TextAnalysisRequest {
  private constructor(
    public readonly text: string,
    public readonly mode: AnalysisModeType,
    public readonly options: SuggestedOptions | undefined
  ) {}

  public static create(
    props: Readonly<TextAnalysisRequestProps>
  ): TextAnalysisRequest {
    const sanitizedText = props.text.trim();
    if (sanitizedText.length === 0) {
      throw new Error('Text cannot be empty');
    }

    if (sanitizedText.length > 8000) {
      throw new Error('Text exceeds maximum length of 8000 characters');
    }

    return new TextAnalysisRequest(sanitizedText, props.mode, props.options);
  }
}
