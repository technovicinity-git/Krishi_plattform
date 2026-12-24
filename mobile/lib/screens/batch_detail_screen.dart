import 'package:flutter/material.dart';

import '../core/files.dart';
import '../core/format.dart';
import '../core/models.dart';
import '../l10n/app_localizations.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'animal_sheet.dart';
import 'decisions.dart';
import 'forms.dart';
import 'steward_screens.dart';

/// One batch: summary, what the viewer can do, sale & settlement, money,
/// animals, fund requests, expenses and the timeline.
class BatchDetailScreen extends StatefulWidget {
  const BatchDetailScreen({super.key, required this.id});
  final String id;

  @override
  State<BatchDetailScreen> createState() => _BatchDetailScreenState();
}

class _BatchDetailScreenState extends State<BatchDetailScreen> {
  final _loader = GlobalKey<LoaderState<InvestmentDetail>>();
  String? _title;
  String? _reference;

  Future<void> _reload() async => _loader.currentState?.reload();

  /// Opens a form sheet and reloads when it saved something.
  Future<void> _open(Widget form) async {
    final saved = await showFormSheet<bool>(context, builder: (_) => form);
    if (saved == true && mounted) {
      showSnack(context, context.l.saved);
      _reload();
    }
  }

  Future<void> _decided(Future<bool> decision) async {
    if (await decision) _reload();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Text(_title ?? ''),
          actions: [
            if (_reference != null)
              IconButton(
                tooltip: context.l.downloadStatement,
                icon: const Icon(Icons.picture_as_pdf_outlined),
                onPressed: () => openStatement(context, '/api/reports/investment/${widget.id}', 'krishi-$_reference.pdf'),
              ),
            if (_reference != null)
              IconButton(
                tooltip: context.l.downloadAgreement,
                icon: const Icon(Icons.assignment_outlined),
                onPressed: () => openStatement(context, '/api/agreements/investment/${widget.id}', 'hadiana-agreement-$_reference.pdf'),
              ),
          ],
        ),
        body: Loader<InvestmentDetail>(
          key: _loader,
          load: () async {
            final b = InvestmentDetail(await context.api.get('/api/mobile/v1/investments/${widget.id}'));
            if (mounted) {
              setState(() {
                _title = b.plan(context.lang);
                _reference = b.reference;
              });
            }
            return b;
          },
          builder: (context, b, _) => ListView(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
            children: [
              ResponsiveBody(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  _Header(b: b),
                  ..._gap(_actions(context, b)),
                  if (b.sale != null) ...[const SizedBox(height: 12), _SaleCard(b: b, onDecide: _decided)],
                  if (b.canReview) ...[const SizedBox(height: 12), _ReviewCard(b: b, onSaved: _reload)],
                  const SizedBox(height: 12),
                  _MoneyCard(b: b),
                  if (b.monthlyPay != null) ...[const SizedBox(height: 12), _MonthlyPayCard(pay: b.monthlyPay!)],
                  const SizedBox(height: 12),
                  _AnimalsCard(b: b, onChanged: _reload, onDecide: _decided),
                  const SizedBox(height: 12),
                  _FundRequestsCard(b: b, onDecide: _decided),
                  const SizedBox(height: 12),
                  _ExpensesCard(b: b, onDecide: _decided),
                  const SizedBox(height: 12),
                  _Timeline(b: b),
                ]),
              ),
            ],
          ),
        ),
      );

  List<Widget> _gap(Widget? w) => w == null ? const [] : [const SizedBox(height: 12), w];

  /// The buttons and notices for what this person can do now.
  Widget? _actions(BuildContext context, InvestmentDetail b) {
    final l = context.l;
    final buttons = <Widget>[];
    final notes = <Widget>[];
    final sale = b.sale;
    final saleOpen = sale != null && sale.status != 'rejected';

    if (b.isFarmer) {
      final canSpend = b.stage == 'awaiting_purchase' || b.stage == 'growing_care';
      if (b.stage == 'awaiting_purchase') {
        buttons.add(FilledButton.icon(
          onPressed: () => _open(PurchaseForm(batch: b)),
          icon: const Icon(Icons.shopping_cart_checkout),
          label: Text(l.actConfirmPurchase),
        ));
      }
      if (sale?.status == 'awaiting_remittance') {
        buttons.add(FilledButton.icon(
          onPressed: () => _open(RemitForm(batch: b)),
          icon: const Icon(Icons.send_rounded),
          label: Text(l.actSendMoney(bdt(sale!.toSend))),
        ));
      }
      if (b.raising && !saleOpen) {
        final allDead = b.animals.isNotEmpty && b.animals.every((a) => a.status == 'dead');
        final pendingFunds = b.fundRequests.any((r) => r.status == 'pending');
        final pendingExpenses = b.expenses.any((e) => e.status == 'pending');
        if (allDead) {
          notes.add(InfoBanner(text: l.allAnimalsDied, tone: Tone.danger));
        } else if (b.anyDeathPending) {
          notes.add(InfoBanner(text: l.waitDeathReview, tone: Tone.warning));
        } else if (pendingFunds) {
          notes.add(InfoBanner(text: l.waitPendingFunds, tone: Tone.info));
        } else if (pendingExpenses) {
          notes.add(InfoBanner(text: l.waitPendingExpenses, tone: Tone.info));
        } else {
          buttons.add(FilledButton.icon(
            onPressed: () => _open(SaleForm(batch: b)),
            icon: const Icon(Icons.sell_outlined),
            label: Text(l.actRecordSale),
          ));
        }
      }
      if (canSpend) {
        buttons.add(OutlinedButton.icon(
          onPressed: () => _open(FundRequestForm(batch: b)),
          icon: const Icon(Icons.request_quote_outlined),
          label: Text(l.actFundRequest),
        ));
        buttons.add(OutlinedButton.icon(
          onPressed: () => _open(ExpenseForm(batch: b)),
          icon: const Icon(Icons.receipt_long_outlined),
          label: Text(l.actLogExpense),
        ));
      }
      if (b.stage != 'settled' && b.stage != 'awaiting_farmer') {
        buttons.add(OutlinedButton.icon(
          onPressed: () => _open(UpdateForm(batch: b)),
          icon: const Icon(Icons.campaign_outlined),
          label: Text(l.actPostUpdate),
        ));
      }
    }

    if (b.isSteward) {
      if (b.stage == 'awaiting_farmer') {
        buttons.add(FilledButton.icon(
          onPressed: () => _open(AssignFarmerSheet(investmentId: b.id)),
          icon: const Icon(Icons.person_add_alt_1),
          label: Text(l.assignFarmer),
        ));
      }
      final allGone = b.animals.isNotEmpty && b.animals.every((a) => a.status == 'dead' || a.status == 'death_reported');
      if (b.canCloseTotalLoss) {
        buttons.add(FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: KColors.danger),
          onPressed: () => _open(TotalLossForm(batch: b)),
          icon: const Icon(Icons.report_outlined),
          label: Text(l.actCloseTotalLoss),
        ));
      } else if (allGone && b.raising && !saleOpen) {
        final blocker = b.totalLossBlocker;
        if (blocker == 'death_pending') notes.add(InfoBanner(text: l.blocker_death_pending, tone: Tone.warning));
        if (blocker == 'fund_requests') notes.add(InfoBanner(text: l.blocker_fund_requests, tone: Tone.warning));
      }
    }

    if (buttons.isEmpty && notes.isEmpty) return null;
    return SectionCard(
      title: l.actions,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final n in notes) Padding(padding: const EdgeInsets.only(bottom: 10), child: n),
        for (final btn in buttons) Padding(padding: const EdgeInsets.only(bottom: 8), child: btn),
      ]),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.b});
  final InvestmentDetail b;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(b.reference, style: const TextStyle(fontSize: 12, color: KColors.inkMuted, fontWeight: FontWeight.w600)),
                const SizedBox(height: 2),
                Text(b.plan(lang), style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800)),
                Text(l.startedOn(dateText(lang, b.createdAt)),
                    style: const TextStyle(fontSize: 12, color: KColors.inkMuted)),
              ]),
            ),
            StatusChip(label(lang, 'stage', b.stage), tone: toneFor(b.stage)),
          ]),
          const SizedBox(height: 14),
          _StageBar(stage: b.stage),
          const SizedBox(height: 14),
          KeyValue(l.invested, bdt(b.amount), bold: true),
          KeyValue(l.unitsCount(b.units), l.monthsCount(b.durationMonths)),
          KeyValue(l.estReturn, roiText(b.roiMin, b.roiMax)),
          if (b.viewerRole == 'investor' && b.stage != 'settled' && b.roiMax > 0)
            KeyValue(l.expectedProfit,
                l.expectedProfitRange(bdt(b.amount * b.roiMin / 100), bdt(b.amount * b.roiMax / 100))),
          const Divider(height: 22),
          _Person(role: l.steward, name: b.stewardName, phone: b.stewardPhone),
          _Person(role: l.farmer, name: b.farmerName ?? l.notAssigned, phone: b.farmerPhone),
          if (b.isSteward) _Person(role: l.investor, name: b.investorName, phone: b.investorPhone),
        ]),
      ),
    );
  }
}

/// The batch's journey: bought → raised → sold → settled.
class _StageBar extends StatelessWidget {
  const _StageBar({required this.stage});
  final String stage;
  static const _stages = ['awaiting_farmer', 'awaiting_purchase', 'growing_care', 'sale_pending', 'sold', 'settled'];

  @override
  Widget build(BuildContext context) {
    final at = _stages.indexOf(stage);
    return Row(children: [
      for (var i = 0; i < _stages.length; i++)
        Expanded(
          child: Container(
            height: 6,
            margin: EdgeInsets.only(right: i == _stages.length - 1 ? 0 : 4),
            decoration: BoxDecoration(
              color: i <= at ? KColors.brand : KColors.stone,
              borderRadius: BorderRadius.circular(3),
            ),
          ),
        ),
    ]);
  }
}

class _Person extends StatelessWidget {
  const _Person({required this.role, this.name, this.phone});
  final String role;
  final String? name;
  final String? phone;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(children: [
          SizedBox(width: 96, child: Text(role, style: const TextStyle(color: KColors.inkSecondary, fontSize: 13.5))),
          Expanded(child: Text(name ?? '—', style: const TextStyle(fontWeight: FontWeight.w600))),
          if (phone != null)
            TextButton.icon(
              onPressed: () => callPhone(phone!),
              icon: const Icon(Icons.call_outlined, size: 18),
              label: Text(context.l.call),
            ),
        ]),
      );
}

class _SaleCard extends StatelessWidget {
  const _SaleCard({required this.b, required this.onDecide});
  final InvestmentDetail b;
  final Future<void> Function(Future<bool>) onDecide;

  (String, Tone)? _notice(BuildContext context, Sale s) {
    final l = context.l;
    if (s.totalLoss) {
      return switch (s.status) {
        'awaiting_remittance' => s.remitRejectionReason != null
            ? (l.remitRejected(s.remitRejectionReason!), Tone.danger)
            : (b.isFarmer ? l.totalLossReturnFarmer(bdt(s.cashReturn)) : l.awaitingRemittance(bdt(s.toSend)), Tone.warning),
        'remittance_submitted' => (l.totalLossPending, Tone.danger),
        'rejected' => (l.totalLossRejected(s.rejectionReason ?? ''), Tone.danger),
        'settled' => (l.totalLossSettled, Tone.info),
        _ => null,
      };
    }
    return switch (s.status) {
      'pending_review' => (b.isSteward ? l.salePendingReviewSteward : l.salePendingReview, Tone.info),
      'rejected' => (l.saleRejected(s.rejectionReason ?? ''), Tone.danger),
      'awaiting_remittance' => s.remitRejectionReason != null
          ? (l.remitRejected(s.remitRejectionReason!), Tone.danger)
          : (b.isFarmer ? l.awaitingRemittanceFarmer(bdt(s.toSend)) : l.awaitingRemittance(bdt(s.toSend)), Tone.warning),
      'remittance_submitted' => (l.remittanceSubmitted, Tone.info),
      'settled' => (l.settledNotice, Tone.success),
      _ => null,
    };
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final s = b.sale!;
    final notice = _notice(context, s);
    final st = b.settlement;
    return SectionCard(
      title: s.totalLoss ? l.totalLossTitle : l.saleTitle,
      subtitle: s.reference,
      trailing: StatusChip(label(lang, 'saleStatus', s.status), tone: toneFor(s.status)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (notice != null) ...[InfoBanner(text: notice.$1, tone: notice.$2), const SizedBox(height: 10)],
        if (s.totalLoss)
          KeyValue(l.closedOn, dateText(lang, s.saleDate))
        else ...[
          KeyValue(l.soldFor, bdt(s.saleAmount), bold: true, valueColor: KColors.greenDeep),
          KeyValue(l.animalsSold, '${s.animalsSold}'),
          KeyValue(l.saleDate, dateText(lang, s.saleDate)),
          if (s.buyerName != null) KeyValue(l.buyer, s.buyerName!),
        ],
        if (s.fundsReturned > 0) KeyValue(l.fundsReturned, bdt(s.fundsReturned)),
        if (s.fundsFromWallet > 0) KeyValue(l.fundsFromWallet, bdt(s.fundsFromWallet)),
        if (s.note != null) ...[
          const SizedBox(height: 6),
          Text(s.note!, style: const TextStyle(color: KColors.inkSecondary)),
        ],
        if (s.photoUrl != null || s.remitProofUrl != null) ...[
          const SizedBox(height: 10),
          Wrap(spacing: 8, children: [
            if (s.photoUrl != null) PhotoThumb(s.photoUrl!),
            if (s.remitProofUrl != null) PhotoThumb(s.remitProofUrl!),
          ]),
        ],
        if (b.isSteward && s.status == 'pending_review') ...[
          const SizedBox(height: 12),
          DecisionButtons(
            approveLabel: l.actConfirmSale,
            onApprove: () => onDecide(Decisions.sale(context, s.id, s.saleAmount, approve: true)),
            onReject: () => onDecide(Decisions.sale(context, s.id, s.saleAmount, approve: false)),
          ),
        ],
        if (st != null) ...[
          const Divider(height: 26),
          Text(l.settlementTitle, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
          const SizedBox(height: 6),
          Text(
            st.outcome == 'profit'
                ? l.resultProfit(bdt(st.netResult))
                : st.outcome == 'loss'
                    ? l.resultLoss(bdt(st.netResult.abs()))
                    : l.resultEven,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: st.outcome == 'loss' ? KColors.danger : KColors.greenDeep,
            ),
          ),
          const SizedBox(height: 6),
          KeyValue(l.capital, bdt(st.capital)),
          KeyValue(l.spentOnBatch, '− ${bdt(st.fundsReleased)}'),
          KeyValue(l.soldFor, '+ ${bdt(st.saleAmount)}'),
          KeyValue(l.totalReturn, bdt(st.totalReturn), bold: true),
          const SizedBox(height: 6),
          KeyValue(l.investorPayout, bdt(st.investorPayout), bold: true, valueColor: KColors.greenDeep),
          if (st.farmerShare > 0) KeyValue(l.farmerShare, bdt(st.farmerShare)),
          if (st.stewardShare > 0) KeyValue(l.stewardShare, bdt(st.stewardShare)),
          if (st.platformShare > 0) KeyValue(l.platformShare, bdt(st.platformShare)),
          if (st.note != null) ...[
            const SizedBox(height: 6),
            Text(st.note!, style: const TextStyle(color: KColors.inkSecondary, fontSize: 12.5)),
          ],
        ],
      ]),
    );
  }
}

class _MoneyCard extends StatelessWidget {
  const _MoneyCard({required this.b});
  final InvestmentDetail b;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final s = b.stats;
    return SectionCard(
      title: l.overview,
      child: Column(children: [
        KeyValue(l.invested, bdt(b.amount)),
        KeyValue(l.animalPurchase, bdt(s.purchaseCost)),
        KeyValue(l.paidOut, bdt(s.fundsReleased)),
        KeyValue(l.expensesApproved, bdt(s.expensesApproved)),
        if (s.leftover > 0) KeyValue(l.leftoverFunds, bdt(s.leftover), valueColor: KColors.warning),
        KeyValue(l.spentOnBatch, bdt(s.capitalSpent), bold: true),
      ]),
    );
  }
}

/// Steward: their monthly pay for this batch and how it met the 5% share.
class _MonthlyPayCard extends StatelessWidget {
  const _MonthlyPayCard({required this.pay});
  final MonthlyPay pay;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final settled = pay.settled;
    num n(Object? v) => v is num ? v : num.tryParse('$v') ?? 0;
    return SectionCard(
      title: l.mpTitle,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text(l.mpHint, style: const TextStyle(fontSize: 12.5, color: KColors.inkSecondary, height: 1.4)),
        const SizedBox(height: 8),
        if (pay.rate != null) KeyValue(l.mpRate, l.mpPerMonth(bdt(pay.rate!))),
        if (pay.start != null) KeyValue(pay.started ? l.mpStarted : l.mpStarts, dateText(lang, pay.start)),
        KeyValue(l.mpReceived, l.mpMonths(pay.sentMonths, bdt(pay.sentTotal))),
        if (pay.dueMonths > 0)
          KeyValue(l.mpWaiting, l.mpMonths(pay.dueMonths, bdt(pay.dueTotal)), valueColor: KColors.warning),
        if (pay.nextDueAt != null) KeyValue(l.mpNextDue, dateText(lang, pay.nextDueAt)),
        for (final p in pay.payments) ...[
          const Divider(height: 14),
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(l.mpMonth((p['monthNo'] as num).toInt()), style: const TextStyle(fontWeight: FontWeight.w600)),
                Text(
                  '${dateText(lang, p['periodStart'])} – ${dateText(lang, p['periodEnd'])}'
                  '${p['atSettlement'] == true ? ' · ${l.mpAtSettlement}' : ''}',
                  style: const TextStyle(fontSize: 12, color: KColors.inkMuted),
                ),
              ]),
            ),
            p['status'] == 'reversed'
                ? Text(l.mpReversed, style: const TextStyle(fontSize: 12, color: KColors.inkMuted))
                : Text('+${bdt(n(p['amount']))}',
                    style: const TextStyle(fontWeight: FontWeight.w600, color: KColors.greenDeep)),
          ]),
        ],
        if (settled != null) ...[
          const Divider(height: 20),
          Text(l.mpSettledTitle, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          KeyValue(l.mpShare, bdt(n(settled['share']))),
          KeyValue(l.mpMonthlyTotal(n(settled['months']).toInt()), bdt(n(settled['monthlyTotal']))),
          if (n(settled['topup']) > 0) KeyValue(l.mpTopup, bdt(n(settled['topup']))),
          if (n(settled['platformLoss']) > 0) KeyValue(l.mpKept, bdt(n(settled['platformLoss']))),
          KeyValue(l.mpTotal, bdt(n(settled['stewardTotal'])), bold: true, valueColor: KColors.greenDeep),
        ],
      ]),
    );
  }
}

class _AnimalsCard extends StatelessWidget {
  const _AnimalsCard({required this.b, required this.onChanged, required this.onDecide});
  final InvestmentDetail b;
  final VoidCallback onChanged;
  final Future<void> Function(Future<bool>) onDecide;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final animals = b.animals;
    int count(String s) => animals.where((a) => a.status == s).length;
    return SectionCard(
      title: l.animalsTitle,
      subtitle: animals.isEmpty ? null : l.animalsSummary(count('active') + count('death_reported'), count('sold'), count('dead')),
      padding: EdgeInsets.zero,
      child: animals.isEmpty
          ? Padding(padding: const EdgeInsets.all(16), child: Text(l.noAnimals))
          : CollapsibleColumn(divided: true, children: [
              for (final a in animals) Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                ListTile(
                  onTap: () async {
                    final changed = await showAnimalSheet(context, animal: a, role: b.viewerRole);
                    if (changed == true) onChanged();
                  },
                  leading: CircleAvatar(
                    backgroundColor: KColors.brandTint,
                    child: Text(a.tag, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: KColors.greenDeep)),
                  ),
                  title: Text(
                    a.currentWeightKg != null ? kg(a.currentWeightKg!) : l.noWeight,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text([
                    if (a.earTag != null) l.earTag(a.earTag!),
                    if (a.gain != null) '${a.gain! >= 0 ? '+' : ''}${kg(a.gain!)}',
                    if (a.breed != null) a.breed!,
                  ].join(' · ')),
                  trailing: StatusChip(label(lang, 'animalStatus', a.status), tone: toneFor(a.status)),
                ),
                if (b.isSteward && a.status == 'death_reported')
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                    child: DecisionButtons(
                      approveLabel: l.confirmDeath,
                      onApprove: () => onDecide(Decisions.death(context, a.id, approve: true)),
                      onReject: () => onDecide(Decisions.death(context, a.id, approve: false)),
                    ),
                  ),
              ]),
            ]),
    );
  }
}

class _FundRequestsCard extends StatelessWidget {
  const _FundRequestsCard({required this.b, required this.onDecide});
  final InvestmentDetail b;
  final Future<void> Function(Future<bool>) onDecide;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final items = b.fundRequests;
    return SectionCard(
      title: l.fundRequestsTitle,
      padding: EdgeInsets.zero,
      child: items.isEmpty
          ? Padding(padding: const EdgeInsets.all(16), child: Text(l.noFundRequests))
          : CollapsibleColumn(divided: true, children: [
              for (final r in items) Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                ListTile(
                  title: Text(label(lang, 'purpose', r.purpose), style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text([
                    '${r.reference} · ${dateText(lang, r.createdAt)}',
                    if (r.rejectionReason != null) l.notAcceptedReason(r.rejectionReason!),
                    if (r.fromUnspent > 0) l.fundFromUnspent(bdt(r.fromUnspent), bdt(r.amount - r.fromUnspent)),
                  ].join('\n')),
                  trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Text(bdt(r.amount), style: const TextStyle(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 4),
                    StatusChip(label(lang, 'status', r.status), tone: toneFor(r.status)),
                  ]),
                ),
                if (b.isSteward && r.status == 'pending')
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                    child: DecisionButtons(
                      onApprove: () => onDecide(Decisions.fundRequest(context, r.id, approve: true)),
                      onReject: () => onDecide(Decisions.fundRequest(context, r.id, approve: false)),
                    ),
                  ),
              ]),
            ]),
    );
  }
}

class _ExpensesCard extends StatelessWidget {
  const _ExpensesCard({required this.b, required this.onDecide});
  final InvestmentDetail b;
  final Future<void> Function(Future<bool>) onDecide;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final items = b.expenses;
    return SectionCard(
      title: l.expensesTitle,
      padding: EdgeInsets.zero,
      child: items.isEmpty
          ? Padding(padding: const EdgeInsets.all(16), child: Text(l.noExpenses))
          : CollapsibleColumn(divided: true, children: [
              for (final e in items) Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                ListTile(
                  leading: e.receiptUrl != null ? PhotoThumb(e.receiptUrl!, size: 44) : null,
                  title: Text(label(lang, 'purpose', e.category), style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text([
                    if (e.description?.isNotEmpty == true) e.description!,
                    dateText(lang, e.createdAt),
                    if (e.rejectionReason != null) l.notAcceptedReason(e.rejectionReason!),
                  ].join('\n')),
                  trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Text(bdt(e.amount), style: const TextStyle(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 4),
                    StatusChip(label(lang, 'status', e.status), tone: toneFor(e.status)),
                  ]),
                ),
                if (b.isSteward && e.status == 'pending')
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                    child: DecisionButtons(
                      onApprove: () => onDecide(Decisions.expense(context, e.id, approve: true)),
                      onReject: () => onDecide(Decisions.expense(context, e.id, approve: false)),
                    ),
                  ),
              ]),
            ]),
    );
  }
}

class _Timeline extends StatelessWidget {
  const _Timeline({required this.b});
  final InvestmentDetail b;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    final items = b.updates;
    return SectionCard(
      title: l.timelineTitle,
      child: items.isEmpty
          ? Text(l.noUpdates)
          : CollapsibleColumn(children: [
              for (final u in items)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      margin: const EdgeInsets.only(top: 5, right: 12),
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                        color: u.superseded ? KColors.inkMuted : KColors.brand,
                        shape: BoxShape.circle,
                      ),
                    ),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Row(children: [
                          Expanded(
                            child: Text(
                              u.title,
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                decoration: u.superseded ? TextDecoration.lineThrough : null,
                                color: u.superseded ? KColors.inkMuted : KColors.ink,
                              ),
                            ),
                          ),
                          if (u.amount != null && u.amount! > 0)
                            Text(bdt(u.amount!), style: const TextStyle(fontWeight: FontWeight.w700)),
                        ]),
                        if (u.superseded) StatusChip(l.replaced),
                        if (u.body?.isNotEmpty == true)
                          Padding(
                            padding: const EdgeInsets.only(top: 2),
                            child: Text(u.body!, style: const TextStyle(color: KColors.inkSecondary, fontSize: 13)),
                          ),
                        const SizedBox(height: 2),
                        Text(
                          [dateText(lang, u.createdAt), if (u.authorRole != null && u.authorRole != 'system') _role(l, u.authorRole!)]
                              .join(' · '),
                          style: const TextStyle(color: KColors.inkMuted, fontSize: 11.5),
                        ),
                        if (u.photoUrl != null) Padding(padding: const EdgeInsets.only(top: 6), child: PhotoThumb(u.photoUrl!)),
                      ]),
                    ),
                  ]),
                ),
            ]),
    );
  }

  String _role(AppLocalizations l, String role) => switch (role) {
        'farmer' => l.role_farmer,
        'steward' => l.role_steward,
        'investor' => l.role_investor,
        'admin' => l.appName,
        _ => role,
      };
}

/// Investor: rate the steward once the batch is settled (one review, editable).
class _ReviewCard extends StatelessWidget {
  const _ReviewCard({required this.b, required this.onSaved});
  final InvestmentDetail b;
  final VoidCallback onSaved;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final review = b.review;
    final rating = (review?['rating'] as num?)?.toInt() ?? 0;
    Future<void> open() async {
      final saved = await showFormSheet<bool>(context, builder: (_) => _ReviewForm(investmentId: b.id, review: review));
      if (saved == true && context.mounted) {
        showSnack(context, l.reviewThanks);
        onSaved();
      }
    }

    return SectionCard(
      title: review == null ? l.rateSteward : l.yourReview,
      trailing: review == null ? null : TextButton(onPressed: open, child: Text(l.editPayout)),
      child: review == null
          ? FilledButton.icon(onPressed: open, icon: const Icon(Icons.star_outline_rounded), label: Text(l.rateSteward))
          : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                for (var i = 0; i < 5; i++)
                  Icon(i < rating ? Icons.star_rounded : Icons.star_outline_rounded, color: const Color(0xFFE0A100)),
              ]),
              if ((review['comment'] as String?)?.isNotEmpty == true) ...[
                const SizedBox(height: 6),
                Text('${review['comment']}', style: const TextStyle(color: KColors.inkSecondary)),
              ],
            ]),
    );
  }
}

class _ReviewForm extends StatefulWidget {
  const _ReviewForm({required this.investmentId, this.review});
  final String investmentId;
  final Json? review;
  @override
  State<_ReviewForm> createState() => _ReviewFormState();
}

class _ReviewFormState extends State<_ReviewForm> {
  late int _rating = (widget.review?['rating'] as num?)?.toInt() ?? 0;
  late final _comment = TextEditingController(text: (widget.review?['comment'] as String?) ?? '');
  bool _busy = false;
  String? _error;

  Future<void> _send() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await context.api.post('/api/reviews', {
        'investment_id': widget.investmentId,
        'rating': _rating,
        'comment': _comment.text.trim(),
      });
      if (mounted) Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    return FormSheet(
      title: l.rateSteward,
      submitLabel: l.submitReview,
      busy: _busy,
      error: _error,
      enabled: _rating > 0,
      onSubmit: _send,
      children: [
        Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          for (var i = 1; i <= 5; i++)
            IconButton(
              iconSize: 40,
              onPressed: () => setState(() => _rating = i),
              icon: Icon(i <= _rating ? Icons.star_rounded : Icons.star_outline_rounded, color: const Color(0xFFE0A100)),
            ),
        ]),
        TextField(controller: _comment, minLines: 3, maxLines: 5, decoration: InputDecoration(labelText: l.optional(l.reviewComment))),
      ],
    );
  }
}
