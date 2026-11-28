import 'package:dio/dio.dart';
import 'package:flutter/services.dart';

String hostRequestFailure(DioException error, String address) {
  final data = error.response?.data;
  final code = data is Map<String, dynamic> ? data['code'] : null;
  final known = <String, String>{
    'PAIRING_USED': 'Mã phòng đã được dùng. Tạo mã mới trên máy tính.',
    'PAIRING_EXPIRED': 'Mã phòng đã hết hạn sau 2 phút. Tạo mã mới trên máy tính.',
    'PAIRING_INVALID': 'Mã phòng không đúng. Kiểm tra 6 chữ số hoặc quét QR mới.',
    'PAIRING_ATTEMPTS_LIMIT': 'Đã nhập sai quá nhiều lần. Đợi một phút rồi dùng mã mới.',
    'ROOM_FULL': 'Phòng đã đủ thiết bị. Chủ phòng cần ngắt bớt thiết bị.',
    'ORIGIN_DENIED': 'Host từ chối nguồn kết nối. Hãy cập nhật cả Windows và Android lên cùng phiên bản.',
  };
  if (code is String && known.containsKey(code)) return '${known[code]} [$code]';
  switch (error.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
      return 'Hết thời gian chờ $address. Kiểm tra IP Wi-Fi/cổng, Windows Firewall và mạng khách/AP Isolation. [TIMEOUT]';
    case DioExceptionType.connectionError:
      return 'Không liên lạc được $address. Giữ ATFUTA Host đang mở, dùng IP Wi-Fi thật của PC và kiểm tra Firewall mạng riêng. [CONNECTION_ERROR]';
    case DioExceptionType.badCertificate:
      return 'Chứng chỉ HTTPS của Host chưa được tin cậy. Dùng địa chỉ HTTP LAN do Host hiển thị hoặc cấu hình chứng chỉ hợp lệ. [TLS_CERTIFICATE]';
    case DioExceptionType.transformTimeout:
      return 'Host đã phản hồi nhưng xử lý dữ liệu quá lâu. Thử lại hoặc cập nhật hai ứng dụng cùng phiên bản. [RESPONSE_TIMEOUT]';
    case DioExceptionType.cancel:
      return 'Yêu cầu đã hủy. Hãy thử kết nối lại. [CANCELLED]';
    case DioExceptionType.badResponse:
      final status = error.response?.statusCode;
      if (status == 401) return 'Mã phòng không hợp lệ hoặc đã hết hạn. Tạo mã mới trên PC. [HTTP 401]';
      if (status == 429) return 'Quá nhiều yêu cầu. Đợi một phút rồi thử lại. [HTTP 429]';
      return 'Host trả lỗi HTTP ${status ?? 'không rõ'}. Kiểm tra đúng ứng dụng/cổng và cập nhật hai thiết bị cùng phiên bản.';
    case DioExceptionType.unknown:
      return 'Không xử lý được phản hồi Host. Kiểm tra IP/cổng và phiên bản ứng dụng. [HOST_RESPONSE]';
  }
}

String storageFailureCode(Object error) {
  if (error is MissingPluginException) return 'STORAGE_PLUGIN_MISSING';
  if (error is PlatformException) {
    final code = error.code.replaceAll(RegExp('[^A-Za-z0-9_-]'), '').take(48);
    return code.isEmpty ? 'STORAGE_PLATFORM_ERROR' : 'STORAGE_$code';
  }
  return 'STORAGE_UNAVAILABLE';
}

extension on String {
  String take(int length) => this.length > length ? substring(0, length) : this;
}
