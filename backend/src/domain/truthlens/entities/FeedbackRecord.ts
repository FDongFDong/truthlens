/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
export interface FeedbackRecordProps {
  id: string;
  analysisId: string;
  type:
    | 'accuracy'
    | 'suggestion'
    | 'performance'
    | 'general'
    | 'false_positive'
    | 'false_negative';
  rating: number;
  actualAiGenerated?: boolean | undefined;
  comment?: string | null | undefined;
  userAgent?: string | null | undefined;
  ipHash: string;
  timestamp: Date;
}

export class FeedbackRecord {
  private constructor(private readonly _props: Readonly<FeedbackRecordProps>) {}

  public static create(props: Readonly<FeedbackRecordProps>): FeedbackRecord {
    return new FeedbackRecord({
      ...props,
      comment: props.comment?.trim() ?? undefined,
      userAgent: props.userAgent ?? undefined,
    });
  }

  public get analysisId(): string {
    return this._props.analysisId;
  }

  public get rating(): number {
    return this._props.rating;
  }

  public get type(): FeedbackRecordProps['type'] {
    return this._props.type;
  }

  public get timestamp(): Date {
    return this._props.timestamp;
  }

  public toJSON(): FeedbackRecordProps {
    return { ...this._props };
  }
}
