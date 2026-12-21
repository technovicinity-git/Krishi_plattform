import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';
import 'models.dart';
import 'push.dart';

/// Who is signed in, their token and the app language. The token lives in
/// the platform's secure storage (Keychain / Keystore).
class Session extends ChangeNotifier implements ApiAuth {
  Session() {
    api = Api(this);
  }

  static const _tokenKey = 'krishi_token';
  static const _localeKey = 'krishi_locale';
  static const _logoKey = 'hadiana_logo_';
  final _storage = const FlutterSecureStorage();

  late final Api api;

  String? _token;
  Me? me;
  String _locale = 'bn';
  bool ready = false;

  /// Logos uploaded in the console (CMS → Branding), by language; a missing
  /// entry means the logo built into the app.
  final Map<String, String> logoUrls = {};

  /// Set when the server rejected the token (expired or signed out elsewhere).
  bool sessionExpired = false;

  @override
  String? get token => _token;

  @override
  String get locale => _locale;

  bool get signedIn => _token != null && me != null;

  Future<void> init() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      _locale = prefs.getString(_localeKey) ?? 'bn';
      for (final lang in const ['en', 'bn']) {
        final url = prefs.getString('$_logoKey$lang');
        if (url != null) logoUrls[lang] = url;
      }
      unawaited(refreshBranding());
      _token = await _storage.read(key: _tokenKey);
      if (_token != null) {
        await refreshMe();
        unawaited(Push.register(api, _locale));
      }
    } catch (_) {
      // Offline or storage unavailable: show the sign-in screen.
      _token = null;
      me = null;
    }
    ready = true;
    notifyListeners();
  }

  /// Fetches the current logos and remembers them for the next start.
  Future<void> refreshBranding() async {
    try {
      final data = await api.get('/api/mobile/v1/branding');
      final prefs = await SharedPreferences.getInstance();
      var changed = false;
      for (final lang in const ['en', 'bn']) {
        final url = data[lang == 'en' ? 'logoEn' : 'logoBn'] as String?;
        if (url == logoUrls[lang]) continue;
        changed = true;
        if (url == null) {
          logoUrls.remove(lang);
          await prefs.remove('$_logoKey$lang');
        } else {
          logoUrls[lang] = url;
          await prefs.setString('$_logoKey$lang', url);
        }
      }
      if (changed) notifyListeners();
    } catch (_) {
      // Offline: keep the logos we have.
    }
  }

  Future<void> refreshMe() async {
    final data = await api.get('/api/mobile/v1/me');
    me = Me.fromJson(data);
    notifyListeners();
  }

  /// Signs in with phone and password. Throws [ApiException] on failure.
  Future<void> signIn(String phone, String password) async {
    final data = await api.post('/api/auth/login', {
      'phone': phone.trim(),
      'password': password,
      'client': 'mobile',
    });
    await _useToken(data);
  }

  /// Stores a token from any sign-in route (login, sign-up, activation) and loads the user.
  Future<void> _useToken(Map<String, dynamic> data) async {
    final token = data['token'] as String?;
    if (token == null) throw ApiException('Sign-in failed');
    _token = token;
    sessionExpired = false;
    await _storage.write(key: _tokenKey, value: token);
    await refreshMe();
    unawaited(Push.register(api, _locale));
  }

  /// Investor sign-up. Signs in straight away; the phone is verified next.
  /// Returns the code when the server shows it (development / staging only).
  Future<String?> registerInvestor({
    required String name,
    required String phone,
    String? email,
    required String password,
    required bool marketingOptIn,
  }) async {
    final data = await api.post('/api/auth/register', {
      'fullName': name.trim(),
      'phone': phone.trim(),
      if (email != null && email.trim().isNotEmpty) 'email': email.trim(),
      'password': password,
      // The sign-up screen only sends after both boxes are ticked.
      'acceptTerms': true,
      'acceptPrivacy': true,
      'marketingOptIn': marketingOptIn,
    });
    await _useToken(data);
    return data['devOtp'] as String?;
  }

  Future<void> verifyPhone(String code) async {
    await api.post('/api/auth/verify-otp', {'otp': code.trim()});
    await refreshMe();
  }

  /// A farmer sets their password with the code their steward gave them.
  Future<void> activateFarmer({required String phone, required String code, required String password}) async {
    final data = await api.post('/api/auth/farmer-activate', {
      'phone': phone.trim(),
      'otp': code.trim(),
      'password': password,
    });
    await _useToken(data);
  }

  /// Steward sign-up (step 1). Details and Krishi's approval come next.
  Future<void> registerSteward({
    required String name,
    required String phone,
    String? email,
    required String password,
    required bool marketingOptIn,
  }) async {
    final data = await api.post('/api/auth/steward-register', {
      'fullName': name.trim(),
      'phone': phone.trim(),
      if (email != null && email.trim().isNotEmpty) 'email': email.trim(),
      'password': password,
      'acceptTerms': true,
      'acceptPrivacy': true,
      'marketingOptIn': marketingOptIn,
    });
    await _useToken(data);
  }

  /// After a password change the server signs out every other device and
  /// returns a fresh token for this one.
  Future<void> replaceToken(String token) async {
    _token = token;
    await _storage.write(key: _tokenKey, value: token);
  }

  /// Signs this account out on every phone and browser, including this one.
  Future<void> signOutEverywhere() async {
    await api.post('/api/auth/logout-all');
    await signOut();
  }

  Future<void> signOut() async {
    // Stop pushes to this phone (works without a session).
    unawaited(Push.unregister(api));
    _token = null;
    me = null;
    await _storage.delete(key: _tokenKey);
    notifyListeners();
  }

  Future<void> setLocale(String value) async {
    if (value == _locale) return;
    _locale = value;
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_localeKey, value);
    // Pushes follow the app language.
    if (signedIn) unawaited(Push.register(api, value));
  }

  void setUnread(int count) {
    if (me == null || me!.unreadNotifications == count) return;
    me = me!.copyWith(unreadNotifications: count);
    notifyListeners();
  }

  @override
  void onUnauthorized() {
    if (_token == null) return;
    sessionExpired = true;
    signOut();
  }
}

/// The app logo (emblem and name) in the given language: Bangla for "bn", English otherwise.
String logoAsset(String locale) => locale == 'bn' ? 'assets/logo_bn.png' : 'assets/logo_en.png';
