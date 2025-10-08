/**
 * WCAG 2.1 AA 접근성 준수 테스트
 *
 * 의도: TruthLens 애플리케이션의 웹 접근성 표준 준수 검증
 * 범위: 색상 대비, 키보드 네비게이션, 스크린 리더, ARIA
 * 기준: WCAG 2.1 AA 레벨 완전 준수
 */

import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { koreanTestHelpers } from '../../tests/setup-enhanced';

// 테스트 대상 컴포넌트들
const AccessibleButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  variant?: 'primary' | 'secondary' | 'danger';
}> = ({ children, onClick, disabled, ariaLabel, variant = 'primary' }) => {
  const baseClasses = 'px-4 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 disabled:bg-blue-300',
    secondary: 'bg-gray-600 text-white hover:bg-gray-700 focus:ring-gray-500 disabled:bg-gray-300',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-red-300',
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={`accessible-button-${variant}`}
    >
      {children}
    </button>
  );
};

const AccessibleForm: React.FC = () => {
  const [formData, setFormData] = React.useState({
    text: '',
    mode: 'lite',
    email: '',
  });

  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!formData.text.trim()) {
      newErrors.text = '텍스트는 필수 입력 항목입니다.';
    }

    if (!formData.email.trim()) {
      newErrors.email = '이메일은 필수 입력 항목입니다.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = '올바른 이메일 형식을 입력해주세요.';
    }

    setErrors(newErrors);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 id="form-title">AI 텍스트 분석 요청</h1>

      {/* 텍스트 입력 필드 */}
      <div className="mb-4">
        <label htmlFor="text-input" className="block text-sm font-medium text-gray-700 mb-1">
          분석할 텍스트 *
        </label>
        <textarea
          id="text-input"
          value={formData.text}
          onChange={(e) => setFormData({ ...formData, text: e.target.value })}
          className={`w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.text ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="여기에 텍스트를 입력하세요"
          aria-describedby={errors.text ? 'text-error' : 'text-help'}
          aria-invalid={!!errors.text}
          required
          rows={4}
        />
        {!errors.text && (
          <div id="text-help" className="text-sm text-gray-600 mt-1">
            분석하고 싶은 텍스트를 입력해주세요. 최소 10자 이상 권장합니다.
          </div>
        )}
        {errors.text && (
          <div id="text-error" className="text-sm text-red-600 mt-1" role="alert">
            {errors.text}
          </div>
        )}
      </div>

      {/* 모드 선택 */}
      <fieldset className="mb-4">
        <legend className="text-sm font-medium text-gray-700 mb-2">분석 모드 선택</legend>
        <div className="space-y-2">
          <label className="flex items-center">
            <input
              type="radio"
              name="mode"
              value="lite"
              checked={formData.mode === 'lite'}
              onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
            />
            <span className="ml-2 text-sm text-gray-700">Lite 모드 (빠른 분석)</span>
          </label>
          <label className="flex items-center">
            <input
              type="radio"
              name="mode"
              value="pro"
              checked={formData.mode === 'pro'}
              onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
            />
            <span className="ml-2 text-sm text-gray-700">Pro 모드 (상세 분석)</span>
          </label>
        </div>
      </fieldset>

      {/* 이메일 입력 (선택사항) */}
      <div className="mb-6">
        <label htmlFor="email-input" className="block text-sm font-medium text-gray-700 mb-1">
          이메일 주소 *
        </label>
        <input
          type="email"
          id="email-input"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className={`w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.email ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="example@domain.com"
          aria-describedby={errors.email ? 'email-error' : 'email-help'}
          aria-invalid={!!errors.email}
          required
        />
        {!errors.email && (
          <div id="email-help" className="text-sm text-gray-600 mt-1">
            분석 완료 시 결과를 받을 이메일 주소입니다.
          </div>
        )}
        {errors.email && (
          <div id="email-error" className="text-sm text-red-600 mt-1" role="alert">
            {errors.email}
          </div>
        )}
      </div>

      {/* 제출 버튼 */}
      <AccessibleButton type="submit" variant="primary">
        분석 시작
      </AccessibleButton>
    </form>
  );
};

const AccessibleModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  React.useEffect(() => {
    if (isOpen) {
      // 모달이 열릴 때 첫 번째 포커스 가능한 요소로 포커스 이동
      const firstFocusable = document.querySelector('[data-testid="modal-close"]') as HTMLElement;
      firstFocusable?.focus();

      // ESC 키로 모달 닫기
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };

      // Note: keydown can't be passive when using preventDefault
      const options: AddEventListenerOptions = { capture: false };
      document.addEventListener('keydown', handleEscape, options);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 id="modal-title" className="text-lg font-semibold text-gray-900">
            {title}
          </h2>
          <button
            data-testid="modal-close"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
            aria-label="모달 닫기"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};

describe('WCAG 2.1 AA 접근성 준수', () => {
  describe('색상 대비 (Color Contrast)', () => {
    it('텍스트와 배경 간 충분한 대비를 가져야 함', async () => {
      const { container } = render(
        <div>
          <AccessibleButton variant="primary">기본 버튼</AccessibleButton>
          <AccessibleButton variant="secondary">보조 버튼</AccessibleButton>
          <AccessibleButton variant="danger">위험 버튼</AccessibleButton>
        </div>
      );

      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true }
        }
      });

      expect(results.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);
    });

    it('비활성화된 요소도 적절한 대비를 가져야 함', async () => {
      const { container } = render(
        <AccessibleButton disabled variant="primary">
          비활성화된 버튼
        </AccessibleButton>
      );

      const results = await axe(container);
      expect(results.violations).toHaveLength(0);
    });

    it('다크 테마에서도 충분한 대비를 가져야 함', async () => {
      koreanTestHelpers.switchTheme('dark');

      const { container } = render(
        <div className="dark:bg-gray-900 dark:text-white p-4">
          <AccessibleButton variant="primary">다크 테마 버튼</AccessibleButton>
        </div>
      );

      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true }
        }
      });

      expect(results.violations.filter(v => v.id === 'color-contrast')).toHaveLength(0);
    });
  });

  describe('키보드 네비게이션 (Keyboard Navigation)', () => {
    it('모든 상호작용 요소가 키보드로 접근 가능해야 함', async () => {
      const user = userEvent.setup();

      render(<AccessibleForm />);

      // Tab으로 모든 요소 순회
      await user.tab(); // 텍스트 영역
      expect(screen.getByLabelText(/분석할 텍스트/)).toHaveFocus();

      await user.tab(); // Lite 모드 라디오
      expect(screen.getByDisplayValue('lite')).toHaveFocus();

      await user.tab(); // Pro 모드 라디오
      expect(screen.getByDisplayValue('pro')).toHaveFocus();

      await user.tab(); // 이메일 입력
      expect(screen.getByLabelText(/이메일 주소/)).toHaveFocus();

      await user.tab(); // 제출 버튼
      expect(screen.getByRole('button', { name: /분석 시작/ })).toHaveFocus();
    });

    it('Space와 Enter 키로 버튼 활성화가 가능해야 함', async () => {
      const mockClick = vi.fn();
      const user = userEvent.setup();

      render(<AccessibleButton onClick={mockClick}>테스트 버튼</AccessibleButton>);

      const button = screen.getByRole('button', { name: /테스트 버튼/ });

      // Enter로 활성화
      await user.click(button);
      await user.keyboard('{Enter}');
      expect(mockClick).toHaveBeenCalled();

      mockClick.mockClear();

      // Space로 활성화
      await user.keyboard(' ');
      expect(mockClick).toHaveBeenCalled();
    });

    it('모달에서 포커스 트랩이 올바르게 동작해야 함', async () => {
      const user = userEvent.setup();
      let isModalOpen = true;
      const closeModal = () => { isModalOpen = false; };

      const { rerender } = render(
        <AccessibleModal isOpen={isModalOpen} onClose={closeModal} title="테스트 모달">
          <p>모달 내용</p>
          <AccessibleButton onClick={closeModal}>닫기</AccessibleButton>
        </AccessibleModal>
      );

      // 모달이 열리면 닫기 버튼에 포커스
      expect(screen.getByTestId('modal-close')).toHaveFocus();

      // ESC 키로 모달 닫기
      await user.keyboard('{Escape}');

      // 모달이 닫혔는지 확인을 위해 리렌더링
      rerender(
        <AccessibleModal isOpen={false} onClose={closeModal} title="테스트 모달">
          <p>모달 내용</p>
        </AccessibleModal>
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('스크린 리더 (Screen Reader)', () => {
    it('적절한 ARIA 라벨이 설정되어야 함', () => {
      render(<AccessibleForm />);

      // 폼 제목
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('AI 텍스트 분석 요청');

      // 필수 입력 필드 라벨
      expect(screen.getByLabelText(/분석할 텍스트 \*/)).toBeInTheDocument();
      expect(screen.getByLabelText(/이메일 주소 \*/)).toBeInTheDocument();

      // 라디오 버튼 그룹
      expect(screen.getByRole('group', { name: /분석 모드 선택/ })).toBeInTheDocument();
    });

    it('에러 메시지가 스크린 리더에 적절히 알려져야 함', async () => {
      const user = userEvent.setup();

      render(<AccessibleForm />);

      // 빈 폼 제출
      const submitButton = screen.getByRole('button', { name: /분석 시작/ });
      await user.click(submitButton);

      // 에러 메시지가 role="alert"로 설정되어야 함
      const textError = screen.getByRole('alert', { name: /텍스트는 필수 입력 항목입니다/ });
      const emailError = screen.getByRole('alert', { name: /이메일은 필수 입력 항목입니다/ });

      expect(textError).toBeInTheDocument();
      expect(emailError).toBeInTheDocument();

      // aria-invalid 속성 설정 확인
      expect(screen.getByLabelText(/분석할 텍스트/)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText(/이메일 주소/)).toHaveAttribute('aria-invalid', 'true');
    });

    it('도움말 텍스트가 적절히 연결되어야 함', () => {
      render(<AccessibleForm />);

      const textInput = screen.getByLabelText(/분석할 텍스트/);
      const emailInput = screen.getByLabelText(/이메일 주소/);

      // aria-describedby로 도움말 연결
      expect(textInput).toHaveAttribute('aria-describedby', 'text-help');
      expect(emailInput).toHaveAttribute('aria-describedby', 'email-help');

      // 도움말 텍스트 존재
      expect(screen.getByText(/최소 10자 이상 권장/)).toBeInTheDocument();
      expect(screen.getByText(/분석 완료 시 결과를 받을 이메일/)).toBeInTheDocument();
    });

    it('라이브 리전이 적절히 설정되어야 함', async () => {
      const user = userEvent.setup();

      render(<AccessibleForm />);

      // 텍스트 입력
      const textInput = screen.getByLabelText(/분석할 텍스트/);
      await user.type(textInput, '테스트 텍스트');

      // 폼 제출로 에러 생성
      await user.click(screen.getByRole('button', { name: /분석 시작/ }));

      // 에러 메시지가 즉시 스크린 리더에 알려짐
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  describe('ARIA 속성 (ARIA Attributes)', () => {
    it('모달의 ARIA 속성이 올바르게 설정되어야 함', () => {
      render(
        <AccessibleModal isOpen={true} onClose={() => {}} title="테스트 모달">
          <p>모달 내용</p>
        </AccessibleModal>
      );

      const modal = screen.getByRole('dialog');

      expect(modal).toHaveAttribute('aria-modal', 'true');
      expect(modal).toHaveAttribute('aria-labelledby', 'modal-title');

      const title = screen.getByText('테스트 모달');
      expect(title).toHaveAttribute('id', 'modal-title');
    });

    it('버튼의 ARIA 라벨이 적절해야 함', () => {
      render(
        <AccessibleButton ariaLabel="사용자 정의 라벨">
          아이콘만 있는 버튼
        </AccessibleButton>
      );

      const button = screen.getByLabelText('사용자 정의 라벨');
      expect(button).toBeInTheDocument();
    });

    it('required 필드가 적절히 표시되어야 함', () => {
      render(<AccessibleForm />);

      const textInput = screen.getByLabelText(/분석할 텍스트/);
      const emailInput = screen.getByLabelText(/이메일 주소/);

      expect(textInput).toHaveAttribute('required');
      expect(emailInput).toHaveAttribute('required');
      expect(textInput).toHaveAttribute('aria-required', 'true');
      expect(emailInput).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('전체 페이지 접근성', () => {
    it('전체 폼이 WCAG 2.1 AA 기준을 충족해야 함', async () => {
      const { container } = render(<AccessibleForm />);

      const results = await axe(container, {
        tags: ['wcag2a', 'wcag2aa'],
      });

      expect(results.violations).toHaveLength(0);
    });

    it('모달 포함 전체 인터페이스가 접근성 기준을 충족해야 함', async () => {
      const { container } = render(
        <div>
          <AccessibleForm />
          <AccessibleModal isOpen={true} onClose={() => {}} title="분석 결과">
            <p>분석이 완료되었습니다.</p>
            <AccessibleButton variant="primary">결과 확인</AccessibleButton>
          </AccessibleModal>
        </div>
      );

      const results = await axe(container, {
        tags: ['wcag2a', 'wcag2aa'],
        rules: {
          // 추가적인 접근성 규칙들
          'landmark-unique': { enabled: true },
          'page-has-heading-one': { enabled: true },
          'region': { enabled: true },
        }
      });

      expect(results.violations).toHaveLength(0);
    });

    it('한국어 콘텐츠가 스크린 리더에서 올바르게 읽혀야 함', () => {
      render(<AccessibleForm />);

      // 한국어 텍스트가 포함된 라벨들
      const koreanLabels = [
        screen.getByLabelText(/분석할 텍스트/),
        screen.getByLabelText(/이메일 주소/),
        screen.getByText(/분석 모드 선택/),
      ];

      koreanLabels.forEach(element => {
        expect(element).toBeInTheDocument();
        // 한국어 텍스트 유효성 검증
        if (element.textContent) {
          expect(element.textContent).toBeValidKoreanText();
        }
      });
    });
  });

  describe('색각 이상 사용자 지원', () => {
    it('색상에만 의존하지 않는 정보 전달을 해야 함', () => {
      render(<AccessibleForm />);

      // 에러 상태를 색상과 함께 텍스트/아이콘으로도 표시
      const textInput = screen.getByLabelText(/분석할 텍스트/);

      // 에러 상태 시뮬레이션을 위해 직접 에러 생성
      fireEvent.submit(screen.getByRole('button', { name: /분석 시작/ }));

      // 에러가 색상뿐만 아니라 텍스트로도 표시됨
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(textInput).toHaveAttribute('aria-invalid', 'true');
    });
  });
});