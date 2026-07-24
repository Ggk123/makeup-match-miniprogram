define(['jquery', 'bootstrap', 'backend', 'table', 'form'], function ($, undefined, Backend, Table, Form) {

    var Controller = {
        index: function () {
            Table.api.init({
                extend: {
                    index_url: 'look/creator_apply/index' + location.search,
                    del_url: 'look/creator_apply/del',
                    table: 'look_creator_apply',
                }
            });

            var table = $("#table");

            table.bootstrapTable({
                url: $.fn.bootstrapTable.defaults.extend.index_url,
                pk: 'id',
                sortName: 'id',
                sortOrder: 'desc',
                fixedColumns: true,
                fixedRightNumber: 1,
                columns: [
                    [
                        {checkbox: true},
                        {field: 'id', title: __('Id')},
                        {field: 'name', title: __('Name'), operate: 'LIKE'},
                        {field: 'contact_email', title: __('Contact_email'), operate: 'LIKE'},
                        {field: 'style', title: __('Style'), operate: 'LIKE'},
                        {field: 'douyin_url', title: __('Douyin_url'), operate: 'LIKE', formatter: Table.api.formatter.url},
                        {field: 'status', title: __('Status'), searchList: {"pending": __('Pending'), "approved": __('Approved'), "rejected": __('Rejected')}, formatter: Table.api.formatter.status},
                        {field: 'review_note', title: __('Review_note'), operate: 'LIKE', table: table, class: 'autocontent', formatter: Table.api.formatter.content},
                        {field: 'createtime', title: __('Createtime'), operate: 'RANGE', addclass: 'datetimerange', autocomplete: false, formatter: Table.api.formatter.datetime},
                        {
                            field: 'operate',
                            title: __('Operate'),
                            table: table,
                            events: Table.api.events.operate,
                            buttons: [
                                {
                                    name: 'detail',
                                    text: '审核',
                                    title: '入驻审核',
                                    classname: 'btn btn-xs btn-primary btn-dialog',
                                    icon: 'fa fa-eye',
                                    url: 'look/creator_apply/detail'
                                }
                            ],
                            formatter: Table.api.formatter.operate
                        }
                    ]
                ]
            });

            Table.api.bindevent(table);
        },
        detail: function () {
            var wrap = $('.review-actions');
            if (!wrap.length) {
                return;
            }

            var ids = wrap.data('ids');

            wrap.on('click', '.btn-approve', function () {
                Layer.confirm('确认通过该申请，并加入公开博主库？', function (index) {
                    Layer.close(index);
                    Fast.api.ajax({
                        url: 'look/creator_apply/approve/ids/' + ids,
                        type: 'post'
                    }, function () {
                        Layer.closeAll();
                        parent.$(".btn-refresh").trigger("click");
                    });
                });
            });

            wrap.on('click', '.btn-reject', function () {
                var note = $.trim($('#review-note').val());
                if (!note) {
                    Toastr.error('请填写拒绝原因');
                    return;
                }
                Layer.confirm('确认拒绝该申请？', function (index) {
                    Layer.close(index);
                    Fast.api.ajax({
                        url: 'look/creator_apply/reject/ids/' + ids,
                        type: 'post',
                        data: {review_note: note}
                    }, function () {
                        Layer.closeAll();
                        parent.$(".btn-refresh").trigger("click");
                    });
                });
            });
        },
        api: {
            bindevent: function () {
                Form.api.bindevent($("form[role=form]"));
            }
        }
    };
    return Controller;
});
