package kr.kkuljam;

import android.app.Activity;
import android.graphics.Typeface;
import android.os.Bundle;
import android.widget.ScrollView;
import android.widget.TextView;

public final class DataNoticeActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView scroll = new ScrollView(this);
        TextView info = new TextView(this);
        int padding = Math.round(24 * getResources().getDisplayMetrics().density);
        info.setPadding(padding, padding, padding, padding);
        info.setTypeface(Typeface.createFromAsset(getAssets(), "fonts/NanumSquareRoundR.ttf"));
        info.setTextSize(18);
        info.setLineSpacing(0f, 1.2f);
        info.setText("꿀잠의 데이터 사용\n\n삼성 헬스가 공유한 수면 시작·종료 시각을 읽습니다. 사용 정보 접근을 따로 허용하면 앱 이름과 화면에 있었던 시간을 수면 시각과 함께 보여줍니다.\n\n기기에서 읽은 기록은 메모리에서 처리합니다. 주민과 나눈 일상 DM, 공감, 친밀도는 이 기기에 저장되며 앱의 데이터 메뉴에서 지울 수 있습니다. 밤 문자는 기기 안에서만 오가고 대화창을 닫으면 사라집니다. 설정에서 각 권한을 취소할 수 있습니다.");
        scroll.addView(info);
        setContentView(scroll);
    }
}
